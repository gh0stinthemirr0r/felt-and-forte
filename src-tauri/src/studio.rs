//! The Tauri state mutex serializes local access. BEGIN IMMEDIATE also protects
//! the read/compare/write step if a second SQLite connection races a save.
use rusqlite::{params, Connection, ErrorCode, OptionalExtension, TransactionBehavior};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use std::{fs, io, path::PathBuf, time::Duration};

const DATABASE: &str = "studio.sqlite3";
const MIRROR: &str = "studio.recovery.json";
const INVALID: &str = "Studio data is damaged. The original files have been preserved.";
const NEWER: &str = "This studio requires a different app version. Its data was left intact.";
const MAX_REVISION: u64 = (1 << 53) - 1;

#[derive(Serialize, Debug)]
pub struct Snapshot {
    data: Option<String>,
    revision: u64,
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    recovered: bool,
}

pub struct Commit {
    pub revision: u64,
    pub backed_up: bool,
}

#[derive(Serialize, Deserialize)]
struct Record {
    revision: u64,
    data: String,
    digest: Vec<u8>,
}

fn checksum(revision: u64, data: &str) -> Vec<u8> {
    Sha256::new()
        .chain_update(revision.to_le_bytes())
        .chain_update(data.as_bytes())
        .finalize()
        .to_vec()
}

// Keep the frontend's exact JSON string. Inspect just the envelope, so a
// future document cannot be replaced by a blank v1 studio during startup.
fn validate(data: &str) -> Result<(), String> {
    const MALFORMED: &str = "Invalid studio document. Saving was cancelled.";
    #[derive(Deserialize)]
    struct Envelope {
        version: u64,
        #[serde(rename = "profiles")]
        _profiles: Vec<serde::de::IgnoredAny>,
    }
    if !data.trim_start().starts_with('{') {
        return Err(MALFORMED.into());
    }
    let envelope: Envelope = serde_json::from_str(data).map_err(|_| MALFORMED)?;
    if envelope.version != 1 {
        return Err(NEWER.into());
    }
    Ok(())
}

#[cfg(test)]
mod tests;

impl Record {
    fn intact(&self) -> bool {
        (1..=MAX_REVISION).contains(&self.revision)
            && self.digest == checksum(self.revision, &self.data)
    }

    fn load(db: &Connection) -> rusqlite::Result<Option<Self>> {
        db.query_row(
            "SELECT revision, data, digest FROM studio WHERE id = 1",
            [],
            |row| {
                Ok(Self {
                    revision: row.get::<_, i64>(0)? as u64,
                    data: row.get(1)?,
                    digest: row.get(2)?,
                })
            },
        )
        .optional()
    }

    fn save(&self, db: &Connection) -> rusqlite::Result<()> {
        db.execute(
            "INSERT OR REPLACE INTO studio(id, revision, data, digest) VALUES(1, ?1, ?2, ?3)",
            params![self.revision as i64, self.data, self.digest],
        )?;
        Ok(())
    }

    fn snapshot(self, recovered: bool) -> Result<Snapshot, String> {
        validate(&self.data)?;
        Ok(Snapshot {
            data: Some(self.data),
            revision: self.revision,
            recovered,
        })
    }
}

pub struct Studio {
    folder: PathBuf,
}

fn db_error(error: rusqlite::Error) -> String {
    format!("Studio storage unavailable: {error}")
}

impl Studio {
    pub fn new(folder: PathBuf) -> Self {
        Self { folder }
    }

    fn open(&self) -> rusqlite::Result<Connection> {
        let db = Connection::open(self.folder.join(DATABASE))?;
        db.busy_timeout(Duration::from_secs(3))?;
        db.execute_batch(
            "PRAGMA journal_mode=WAL;
             PRAGMA synchronous=FULL;
             PRAGMA trusted_schema=OFF;
             CREATE TABLE IF NOT EXISTS studio(
               id INTEGER PRIMARY KEY CHECK(id=1),
               revision INTEGER NOT NULL CHECK(revision > 0),
               data TEXT NOT NULL,
               digest BLOB NOT NULL
             ) STRICT;",
        )?;
        Ok(db)
    }

    // A same-directory, flushed replacement never exposes a half-written
    // mirror. It tracks the latest commit, including profile deletions.
    fn mirror(&self, record: &Record) -> io::Result<()> {
        let mut temp = tempfile::NamedTempFile::new_in(&self.folder)?;
        serde_json::to_writer(&mut temp, record)?;
        temp.as_file().sync_all()?;
        temp.persist(self.folder.join(MIRROR))?;
        Ok(())
    }

    fn restore(&self, physical_damage: bool) -> Result<Snapshot, String> {
        let bytes = fs::read(self.folder.join(MIRROR)).map_err(|_| INVALID)?;
        let record: Record = serde_json::from_slice(&bytes).map_err(|_| INVALID)?;
        if !record.intact() {
            return Err(INVALID.into());
        }
        validate(&record.data)?;
        if physical_damage {
            // Move a corrupt database aside only after confirming a usable
            // recovery copy. A lock, permission or I/O failure never gets here.
            let archive = tempfile::Builder::new()
                .prefix("damaged-")
                .tempdir_in(&self.folder)
                .map_err(|_| INVALID)?
                .keep();
            for suffix in ["-wal", "-shm", ""] {
                let name = format!("{DATABASE}{suffix}");
                let source = self.folder.join(&name);
                if source.try_exists().map_err(|_| INVALID)? {
                    fs::rename(source, archive.join(name)).map_err(|_| INVALID)?;
                }
            }
        }
        let mut db = self.open().map_err(db_error)?;
        let tx = db
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(db_error)?;
        if let Some(current) = Record::load(&tx).map_err(db_error)? {
            if current.intact() {
                return current.snapshot(false);
            }
        }
        record.save(&tx).map_err(db_error)?;
        tx.commit().map_err(db_error)?;
        record.snapshot(true)
    }

    pub fn read(&self) -> Result<Snapshot, String> {
        fs::create_dir_all(&self.folder).map_err(|_| "Cannot open the studio folder")?;
        match self.open().and_then(|db| Record::load(&db)) {
            Ok(Some(record)) if record.intact() => record.snapshot(false),
            Ok(None) if !self.folder.join(MIRROR).try_exists().map_err(|_| INVALID)? => {
                Ok(Snapshot {
                    data: None,
                    revision: 0,
                    recovered: false,
                })
            }
            Ok(_) => self.restore(false),
            Err(e)
                if matches!(
                    e.sqlite_error_code(),
                    Some(ErrorCode::DatabaseCorrupt | ErrorCode::NotADatabase)
                ) =>
            {
                self.restore(true)
            }
            Err(e) => Err(db_error(e)),
        }
    }

    pub fn write(&self, data: &str, expected: u64) -> Result<Commit, String> {
        validate(data)?;
        fs::create_dir_all(&self.folder).map_err(|_| "Cannot open the studio folder")?;
        let mut db = self.open().map_err(db_error)?;
        let tx = db
            .transaction_with_behavior(TransactionBehavior::Immediate)
            .map_err(db_error)?;
        let current = Record::load(&tx).map_err(db_error)?;
        let revision = match current {
            Some(record) if record.intact() => {
                validate(&record.data)?;
                record.revision
            }
            None if !self.folder.join(MIRROR).try_exists().map_err(|_| INVALID)? => 0,
            _ => return Err(INVALID.into()),
        };
        if revision != expected || revision >= MAX_REVISION {
            return Err("Studio conflict: reload to see the latest saved changes.".into());
        }
        let record = Record {
            revision: revision + 1,
            data: data.into(),
            digest: checksum(revision + 1, data),
        };
        record.save(&tx).map_err(db_error)?;
        tx.commit().map_err(db_error)?;
        Ok(Commit {
            revision: record.revision,
            backed_up: self.mirror(&record).is_ok(),
        })
    }
}
