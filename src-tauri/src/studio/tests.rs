use super::*;
use std::sync::{Arc, Barrier};

const EMPTY: &str = r#"{"version":1,"profiles":[],"volume":0.62}"#;
const PLAYER: &str = r#"{"version":1,"profiles":[{"name":"Zoë ♩","visits":[]}],"volume":0.35}"#;

fn studio() -> (tempfile::TempDir, Studio) {
    let dir = tempfile::tempdir().unwrap();
    let studio = Studio::new(dir.path().to_owned());
    (dir, studio)
}

#[test]
fn blank_studio_and_exact_round_trip_across_restart() {
    let (dir, store) = studio();
    let first = serde_json::to_value(store.read().unwrap()).unwrap();
    assert_eq!(first, serde_json::json!({"data": null, "revision": 0}));
    let saved = store.write(PLAYER, 0).unwrap();
    assert!(saved.backed_up);
    assert_eq!(saved.revision, 1);
    let reopened = Studio::new(dir.path().to_owned());
    let result = serde_json::to_value(reopened.read().unwrap()).unwrap();
    assert_eq!(result, serde_json::json!({"data": PLAYER, "revision": 1}));
}

#[test]
fn racing_connections_with_one_expected_revision_commit_only_once() {
    let (dir, store) = studio();
    store.write(EMPTY, 0).unwrap();
    let barrier = Arc::new(Barrier::new(2));
    let writers = [EMPTY, PLAYER].map(|data| {
        let connection = Studio::new(dir.path().to_owned());
        let go = barrier.clone();
        std::thread::spawn(move || {
            go.wait();
            connection.write(data, 1).map(|c| (c.revision, data))
        })
    });
    let results = writers.map(|writer| writer.join().unwrap());
    let winners: Vec<_> = results.iter().filter_map(|r| r.as_ref().ok()).collect();
    assert_eq!(winners.len(), 1);
    assert_eq!(winners[0].0, 2);
    assert!(results
        .iter()
        .any(|r| matches!(r,Err(e) if e.starts_with("Studio conflict:"))));
    let saved = store.read().unwrap();
    assert_eq!(saved.data.as_deref(), Some(winners[0].1));
    assert_eq!(saved.revision, 2);
}

#[test]
fn invalid_forward_version_and_stale_saves_leave_both_copies_untouched() {
    let (dir, store) = studio();
    store.write(PLAYER, 0).unwrap();
    let mirror = dir.path().join(MIRROR);
    let before = fs::read(&mirror).unwrap();
    for data in [
        "",
        "{}",
        "[1,[]]",
        r#"{"version":2,"profiles":[]}"#,
        r#"{"version":1,"profiles":null}"#,
    ] {
        assert!(store.write(data, 1).is_err());
    }
    assert!(store.write(EMPTY, 0).is_err());
    assert_eq!(store.read().unwrap().data.as_deref(), Some(PLAYER));
    assert_eq!(fs::read(mirror).unwrap(), before);
}

#[test]
fn interrupted_transaction_rolls_back() {
    let (_dir, store) = studio();
    store.write(PLAYER, 0).unwrap();
    {
        let mut db = store.open().unwrap();
        let tx = db.transaction().unwrap();
        tx.execute("DELETE FROM studio", []).unwrap();
        // Drop without commit.
    }
    let saved = store.read().unwrap();
    assert_eq!(saved.data.as_deref(), Some(PLAYER));
    assert!(!saved.recovered);
}

#[test]
fn bad_digest_recovers_latest_commit_without_reviving_deleted_profiles() {
    let (_dir, store) = studio();
    store.write(PLAYER, 0).unwrap();
    store.write(EMPTY, 1).unwrap();
    store
        .open()
        .unwrap()
        .execute("UPDATE studio SET digest = x'01'", [])
        .unwrap();
    assert!(store.write(PLAYER, 2).is_err());
    let saved = store.read().unwrap();
    assert!(saved.recovered);
    assert_eq!(saved.revision, 2);
    assert_eq!(saved.data.as_deref(), Some(EMPTY));
    assert!(!store.read().unwrap().recovered);
    assert_eq!(store.write(PLAYER, 2).unwrap().revision, 3);
}

#[test]
fn unreadable_database_is_preserved_before_restoring() {
    let (dir, store) = studio();
    store.write(PLAYER, 0).unwrap();
    fs::write(dir.path().join(DATABASE), b"damaged content").unwrap();
    let saved = store.read().unwrap();
    assert!(saved.recovered);
    assert_eq!(saved.data.as_deref(), Some(PLAYER));
    assert!(!store.read().unwrap().recovered);
    let archive = fs::read_dir(dir.path())
        .unwrap()
        .filter_map(Result::ok)
        .find(|entry| entry.file_name().to_string_lossy().starts_with("damaged-"))
        .unwrap();
    assert_eq!(
        fs::read(archive.path().join(DATABASE)).unwrap(),
        b"damaged content"
    );
}

#[test]
fn two_damaged_copies_do_not_silently_reset_to_blank() {
    let (dir, store) = studio();
    store.write(PLAYER, 0).unwrap();
    fs::write(dir.path().join(DATABASE), b"damaged primary").unwrap();
    fs::write(dir.path().join(MIRROR), b"damaged mirror").unwrap();
    assert_eq!(store.read().unwrap_err(), INVALID);
    assert!(store.write(EMPTY, 0).is_err());
    assert_eq!(
        fs::read(dir.path().join(DATABASE)).unwrap(),
        b"damaged primary"
    );
}

#[test]
fn mirror_failure_is_distinct_from_a_failed_primary_commit() {
    let (dir, store) = studio();
    store.write(PLAYER, 0).unwrap();
    fs::remove_file(dir.path().join(MIRROR)).unwrap();
    fs::create_dir(dir.path().join(MIRROR)).unwrap();
    let saved = store.write(EMPTY, 1).unwrap();
    assert!(!saved.backed_up);
    assert_eq!(saved.revision, 2);
    assert_eq!(store.read().unwrap().data.as_deref(), Some(EMPTY));
}
