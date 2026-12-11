$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $PSScriptRoot
Push-Location -LiteralPath $root
$oldPath = $env:Path
$oldMode = $env:APP_MODE
try {
    $runtime = Join-Path $root '.local/rr'
    $node = Join-Path $runtime 'node-v24.24.0-win-x64/node.exe'
    $pm = Join-Path $runtime 'package/bin/pnpm.cjs'
    if (-not (Test-Path -LiteralPath $node) -or -not (Test-Path -LiteralPath $pm)) {
        throw 'Prepare the workspace runtimes as described in README.md first.'
    }
    $env:Path = "$(Split-Path -Parent $node);$oldPath"
    $env:APP_MODE = 'test'
    function Invoke-HubNode {
        & $node @args
        if ($LASTEXITCODE -ne 0) { throw "Hub command failed ($LASTEXITCODE)" }
    }
    Invoke-HubNode $pm install --frozen-lockfile --store-dir "$runtime/store"
    Invoke-HubNode scripts/local-db.mjs
    Invoke-HubNode $pm run db:migrate:test
    Invoke-HubNode $pm run build
    Invoke-HubNode $pm run start:test
} finally {
    $env:Path = $oldPath
    $env:APP_MODE = $oldMode
    Pop-Location
}
