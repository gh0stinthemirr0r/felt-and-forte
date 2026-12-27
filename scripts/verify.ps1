# Run npm.cmd ci once before local verification. This script never reinstalls
# dependencies, publishes a release, or changes the caller's working directory.
[CmdletBinding()]
param()

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

function Invoke-StudioCheck {
    param([string] $Program, [string[]] $Arguments)

    Write-Host ("`n> $Program $($Arguments -join ' ')")
    & $Program @Arguments
    if ($LASTEXITCODE -ne 0) {
        throw "$Program $($Arguments -join ' ') failed with exit code $LASTEXITCODE."
    }
}

Push-Location -LiteralPath (Split-Path -Parent $PSScriptRoot)
try {
    if (-not (Test-Path -LiteralPath 'node_modules/vite/bin/vite.js' -PathType Leaf)) {
        throw 'Missing dependencies. Run npm.cmd ci from the repository root first.'
    }
    Invoke-StudioCheck 'npm.cmd' @('run', 'check')
    Invoke-StudioCheck 'npm.cmd' @('test')
    Invoke-StudioCheck 'npm.cmd' @('run', 'build')
    Invoke-StudioCheck 'npm.cmd' @('run', 'test:openpiano')
    Invoke-StudioCheck 'npm.cmd' @('run', 'overhead')
    Invoke-StudioCheck 'npm.cmd' @('run', 'smoke')
    Invoke-StudioCheck 'node' @('tests/mixer.mjs')
    Invoke-StudioCheck 'npm.cmd' @('run', 'test:voices')
    Invoke-StudioCheck 'npm.cmd' @('run', 'test:samples')
    Invoke-StudioCheck 'npm.cmd' @('run', 'test:hotplug')
    Invoke-StudioCheck 'node' @('tests/beta.mjs')
    Invoke-StudioCheck 'npm.cmd' @('run', 'keyboard-setup')
    Invoke-StudioCheck 'npm.cmd' @('run', 'mirror')

    # The default Tauri feature embeds the production frontend built above.
    $manifest = 'src-tauri/Cargo.toml'
    Invoke-StudioCheck 'cargo' @('fmt', '--manifest-path', $manifest, '--all', '--', '--check')
    Invoke-StudioCheck 'cargo' @('test', '--locked', '--manifest-path', $manifest)
    Invoke-StudioCheck 'cargo' @('clippy', '--locked', '--manifest-path', $manifest, '--all-targets', '--', '-D', 'warnings')
    Invoke-StudioCheck 'cargo' @('build', '--release', '--locked', '--manifest-path', $manifest)
    if (-not (Test-Path -LiteralPath 'src-tauri/target/release/felt-and-forte.exe' -PathType Leaf)) {
        throw 'Expected the Windows release executable in src-tauri/target/release.'
    }
    Write-Host 'Windows beta verification passed.'
}
finally {
    Pop-Location
}
