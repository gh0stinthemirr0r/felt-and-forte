# Package only the release executable, player guide and third-party notices.
# The zip entry list is explicit so development data can never ride along.
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = Split-Path -Parent $PSScriptRoot
$package = Get-Content -LiteralPath (Join-Path $root 'package.json') -Raw | ConvertFrom-Json
$version = $package.version
$config = Get-Content -LiteralPath (Join-Path $root 'src-tauri/tauri.conf.json') -Raw | ConvertFrom-Json
if ($version -notmatch '^\d+\.\d+\.\d+-beta\.\d+$' -or $config.version -ne $version) {
    throw 'Expected matching beta versions in the Tauri and npm manifests.'
}
$binary = Get-Item -LiteralPath (Join-Path $root 'src-tauri/target/release/felt-and-forte.exe')
$pe = [IO.BinaryReader]::new($binary.OpenRead())
try {
    $pe.BaseStream.Position = 0x3c
    $pe.BaseStream.Position = $pe.ReadInt32()
    if ($pe.ReadUInt32() -ne 0x4550 -or $pe.ReadUInt16() -ne 0x8664) {
        throw 'Expected a Windows x64 application.'
    }
} finally { $pe.Dispose() }
if ($binary.VersionInfo.ProductVersion -notin @($version, $version.Split('-')[0])) {
    throw "Executable version $($binary.VersionInfo.ProductVersion) does not match $version."
}
$outDir = [IO.Directory]::CreateDirectory((Join-Path $root 'release')).FullName
$name = "Felt-and-Forte-$version-windows-x64.zip"
$destination = Join-Path $outDir $name
$temp = Join-Path $outDir ([IO.Path]::GetRandomFileName())
$files = [ordered]@{
    'Felt-and-Forte.exe' = $binary.FullName
    'Start here.md' = Join-Path $root 'packaging/Start here.md'
    'licenses/audio/credits.txt' = Join-Path $root 'public/audio/credits.txt'
}
$licenseDir = (Get-Item -LiteralPath (Join-Path $root 'licenses')).FullName
Get-ChildItem -LiteralPath $licenseDir -Recurse -File | Sort-Object FullName | ForEach-Object {
    if ($_.Extension -notin '.md', '.txt', '.html') { throw "Unexpected license document $($_.Name)." }
    $relative = $_.FullName.Substring($licenseDir.Length + 1).Replace('\', '/')
    $files["licenses/$relative"] = $_.FullName
}
foreach ($required in 'licenses/README.md', 'licenses/piano.md', 'licenses/OpenPiano.txt', 'licenses/WebView2-LICENSE.txt', 'licenses/Rust-notices.md') {
    if (-not $files.Contains($required)) { throw "Missing $required." }
}
try {
    $zip = [IO.Compression.ZipFile]::Open($temp, [IO.Compression.ZipArchiveMode]::Create)
    try {
        foreach ($file in $files.GetEnumerator()) {
            [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, $file.Value, $file.Key)
        }
    } finally { $zip.Dispose() }

    $zip = [IO.Compression.ZipFile]::OpenRead($temp)
    try {
        if ($zip.Entries.Count -ne $files.Count) { throw 'Unexpected number of archive entries.' }
        foreach ($file in $files.GetEnumerator()) {
            $entry = $zip.GetEntry($file.Key)
            if (-not $entry -or $entry.Length -eq 0) { throw "Missing or empty $($file.Key)." }
            $stream = $entry.Open()
            try { $actual = (Get-FileHash -InputStream $stream -Algorithm SHA256).Hash }
            finally { $stream.Dispose() }
            if ($actual -ne (Get-FileHash -LiteralPath $file.Value -Algorithm SHA256).Hash) {
                throw "Archive verification failed for $($file.Key)."
            }
        }
    } finally { $zip.Dispose() }
    [IO.File]::Copy($temp, $destination, $true)
} finally {
    if (Test-Path -LiteralPath $temp -PathType Leaf) { Remove-Item -LiteralPath $temp }
}
$digest = (Get-FileHash -LiteralPath $destination -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::WriteAllText("$destination.sha256", "$digest  $name`n", [Text.Encoding]::ASCII)
Write-Host "Verified $($files.Count) files in $destination"
Write-Host "$digest  $name"
