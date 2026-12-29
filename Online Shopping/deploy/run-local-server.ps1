param(
    [Parameter(Mandatory = $true)]
    [string]$PythonPath
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$serverPath = Join-Path $projectRoot "server.py"

$env:HOST = "127.0.0.1"
$env:PORT = "8000"
$env:PUBLIC_BASE_URL = "http://127.0.0.1:8000"
$env:TRUST_PROXY = "0"
$env:NOVA_HIVE_DATABASE = Join-Path $projectRoot "data\nova_hive.sqlite3"

if ([System.IO.Path]::GetFileName($PythonPath) -ieq "py.exe") {
    & $PythonPath -3 -u $serverPath
} else {
    & $PythonPath -u $serverPath
}

exit $LASTEXITCODE
