$ErrorActionPreference = "Stop"

$projectRoot = Split-Path -Parent $PSScriptRoot
$serverPath = Join-Path $projectRoot "server.py"
$runnerPath = Join-Path $PSScriptRoot "run-local-server.ps1"
$taskName = "NovaHive Local Server"

if (-not (Test-Path -LiteralPath $serverPath)) {
    throw "Could not find server.py in $projectRoot."
}

$python = Get-Command py.exe -ErrorAction SilentlyContinue
if (-not $python) {
    $python = Get-Command python.exe -ErrorAction SilentlyContinue
}
if (-not $python) {
    throw "Python was not found. Install Python 3.10 or newer, then run this installer again."
}

$listener = Get-NetTCPConnection -LocalPort 8000 -State Listen -ErrorAction SilentlyContinue
if ($listener) {
    throw "Port 8000 is already in use. Stop the existing server or change its port before installing the startup task."
}

$identity = [System.Security.Principal.WindowsIdentity]::GetCurrent().Name
$powerShell = (Get-Command powershell.exe -ErrorAction Stop).Source
$actionArguments = '-NoProfile -NonInteractive -ExecutionPolicy Bypass -File "' +
    $runnerPath + '" -PythonPath "' + $python.Source + '"'
$action = New-ScheduledTaskAction `
    -Execute $powerShell `
    -Argument $actionArguments `
    -WorkingDirectory $projectRoot
$trigger = New-ScheduledTaskTrigger -AtLogOn -User $identity
$principal = New-ScheduledTaskPrincipal `
    -UserId $identity `
    -LogonType Interactive `
    -RunLevel Limited
$settings = New-ScheduledTaskSettingsSet `
    -StartWhenAvailable `
    -RestartCount 999 `
    -RestartInterval (New-TimeSpan -Minutes 1) `
    -ExecutionTimeLimit ([TimeSpan]::Zero) `
    -MultipleInstances IgnoreNew `
    -AllowStartIfOnBatteries `
    -DontStopIfGoingOnBatteries

Register-ScheduledTask `
    -TaskName $taskName `
    -Action $action `
    -Trigger $trigger `
    -Principal $principal `
    -Settings $settings `
    -Description "Starts the NovaHive local storefront when this Windows user signs in and restarts it after failures." `
    -Force | Out-Null

Start-ScheduledTask -TaskName $taskName

$deadline = (Get-Date).AddSeconds(30)
$ready = $false
while ((Get-Date) -lt $deadline) {
    try {
        $response = Invoke-WebRequest `
            -Uri "http://127.0.0.1:8000/api/me" `
            -UseBasicParsing `
            -TimeoutSec 2
        if ($response.StatusCode -eq 200) {
            $ready = $true
            break
        }
    } catch {
        Start-Sleep -Seconds 1
    }
}

if (-not $ready) {
    $taskInfo = Get-ScheduledTaskInfo -TaskName $taskName
    throw "The startup task was registered, but the server did not become ready. Task result: $($taskInfo.LastTaskResult). Check Task Scheduler for details."
}

Write-Output "NovaHive is running at http://127.0.0.1:8000"
Write-Output "The scheduled task '$taskName' will start it when this Windows user signs in and retry after failures."
