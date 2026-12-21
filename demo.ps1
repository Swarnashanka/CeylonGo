<#
.SYNOPSIS
    Starts the complete CeylonGo demo on one port.

.DESCRIPTION
    Builds the React app, starts the Spring Boot API with the `local` + `demo`
    profiles (seeded tours, believable bookings and payments) and starts the
    single-origin web server that serves the build and proxies /api to it.

    Everything is same-origin on one port, so there is no CORS to explain to
    your client and the refresh-token cookie behaves exactly as it will in
    production.

.PARAMETER Port
    Port for the web server. Default 3000.

.PARAMETER SkipBuild
    Reuse the existing frontend/dist instead of rebuilding.

.PARAMETER NoDemo
    Start without the demo seed data (plain `local` profile).

.EXAMPLE
    .\demo.ps1
    .\demo.ps1 -Port 4000 -SkipBuild
#>
[CmdletBinding()]
param(
    [int]$Port = 3000,
    [switch]$SkipBuild,
    [switch]$NoDemo
)

$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# ------------------------------------------------------------------- tools
$node = (Get-Command node -ErrorAction SilentlyContinue).Source
if (-not $node) {
    $fallback = Join-Path $env:TEMP 'opencode\node\node\node.exe'
    if (Test-Path $fallback) { $node = $fallback }
}
if (-not $node) { throw 'Node.js not found. Install it from https://nodejs.org (LTS is fine).' }

$npm = (Get-Command npm -ErrorAction SilentlyContinue).Source
if (-not $npm -and (Test-Path (Join-Path (Split-Path $node) 'npm.cmd'))) {
    $npm = Join-Path (Split-Path $node) 'npm.cmd'
}
if (-not $npm) { throw 'npm not found next to node.' }

function Wait-Port([int]$p, [int]$seconds = 90) {
    $deadline = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $deadline) {
        if (Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue) { return $true }
        Start-Sleep -Milliseconds 500
    }
    return $false
}

function Test-Url([string]$url, [int]$seconds = 90) {
    $deadline = (Get-Date).AddSeconds($seconds)
    while ((Get-Date) -lt $deadline) {
        try {
            $r = Invoke-WebRequest $url -UseBasicParsing -TimeoutSec 3
            if ($r.StatusCode -eq 200) { return $true }
        } catch { }
        Start-Sleep -Milliseconds 500
    }
    return $false
}

# ------------------------------------------------------------- preflight
$occupied = @()
foreach ($p in @(8080, $Port)) {
    $c = Get-NetTCPConnection -LocalPort $p -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($c) {
        $proc = Get-Process -Id $c.OwningProcess -ErrorAction SilentlyContinue
        $occupied += [pscustomobject]@{ Port = $p; Pid = $c.OwningProcess; Name = $proc.ProcessName }
    }
}
if ($occupied) {
    Write-Host 'Port(s) already in use:' -ForegroundColor Yellow
    $occupied | ForEach-Object { Write-Host ("  {0} -> PID {1} ({2})" -f $_.Port, $_.Pid, $_.Name) -ForegroundColor Yellow }
    $answer = Read-Host 'Stop them and continue? [y/N]'
    if ($answer -notmatch '^[yY]') { Write-Host 'Aborted.'; exit 1 }
    $occupied | ForEach-Object { taskkill /PID $_.Pid /T /F | Out-Null }
    Start-Sleep -Seconds 2
}

# --------------------------------------------------------------- build
if (-not $SkipBuild) {
    Write-Host 'Building the frontend...' -ForegroundColor Cyan
    Push-Location (Join-Path $root 'frontend')
    try {
        & $npm run build
        if ($LASTEXITCODE -ne 0) { throw 'Frontend build failed.' }
    } finally { Pop-Location }
}

$profiles = if ($NoDemo) { 'local' } else { 'local,demo' }

# --------------------------------------------------------------- launch
Write-Host "Starting the API (profiles: $profiles)..." -ForegroundColor Cyan
$api = Start-Process -FilePath 'mvn' `
    -ArgumentList @('-q', 'spring-boot:run', "-Dspring-boot.run.profiles=$profiles") `
    -WorkingDirectory (Join-Path $root 'backend') `
    -PassThru -WindowStyle Hidden

Write-Host "Starting the web server on port $Port..." -ForegroundColor Cyan
$env:PORT = $Port
$web = Start-Process -FilePath $node `
    -ArgumentList @((Join-Path $root 'server\serve.mjs')) `
    -WorkingDirectory $root `
    -PassThru -WindowStyle Hidden -RedirectStandardOutput (Join-Path $env:TEMP 'ceylongo-web.log') `
    -RedirectStandardError (Join-Path $env:TEMP 'ceylongo-web.err')

$localUrl = "http://localhost:$Port"
$lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object { $_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' } |
    Select-Object -First 1).IPAddress

Write-Host 'Waiting for the API...' -ForegroundColor Cyan
if (-not (Test-Url 'http://localhost:8080/actuator/health' 120)) {
    Write-Host 'The API did not come up. Check the Maven window / target logs.' -ForegroundColor Red
}

Write-Host ''
Write-Host '  CeylonGo demo is running' -ForegroundColor Green
Write-Host '  ------------------------'
Write-Host "  Local    $localUrl"
if ($lanIp) { Write-Host "  Network  http://${lanIp}:${Port}" }
Write-Host "  Health   $localUrl/healthz"
Write-Host "  Admin    admin@ceylongo.lk / Admin123!"
if (-not $NoDemo) { Write-Host '  Tourist  sofia.rossi@outlook.com / Demo123!' }
Write-Host ''
Write-Host "  API PID $api.Id   Web PID $web.Id"
Write-Host '  Press Ctrl+C in this window to stop everything.'
Write-Host ''

try {
    while ($true) {
        Start-Sleep -Seconds 5
        if ($api.HasExited) { Write-Host 'The API exited.' -ForegroundColor Red; break }
        if ($web.HasExited) { Write-Host 'The web server exited.' -ForegroundColor Red; break }
    }
} finally {
    foreach ($p in @($api, $web)) {
        if ($p -and -not $p.HasExited) { taskkill /PID $p.Id /T /F 2>$null | Out-Null }
    }
}
