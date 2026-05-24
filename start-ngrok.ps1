###############################################################################
#  HackFlow — ngrok launcher
#  Usage:  .\start-ngrok.ps1
#
#  What it does:
#    1. Starts a single ngrok tunnel: frontend (port 3000)
#    2. Waits for the tunnel URL to come online
#    3. Patches frontend/.env.local and backend/.env with the ngrok URL
#    4. Prints the shareable link
#
#  The backend (:5000) is proxied through Next.js at /backend/*
#  so only ONE URL is needed for everything.
#
#  Prerequisites:
#    - ngrok authenticated.  To add your authtoken:
#      ngrok config add-authtoken <your-token>
#      (get a free token at https://dashboard.ngrok.com/get-started/your-authtoken)
###############################################################################

$ErrorActionPreference = 'Stop'
$projectRoot  = $PSScriptRoot
$configFile   = Join-Path $projectRoot 'ngrok.yml'
$frontendEnv  = Join-Path $projectRoot 'frontend\.env.local'
$backendEnv   = Join-Path $projectRoot 'backend\.env'
$defaultCfg   = "$env:USERPROFILE\AppData\Local\ngrok\ngrok.yml"

Write-Host ""
Write-Host "  HackFlow ngrok launcher" -ForegroundColor Cyan
Write-Host "  ══════════════════════════════════════" -ForegroundColor DarkGray
Write-Host ""

# ── 1. Stop any existing ngrok ────────────────────────────────────
Get-Job | Where-Object { $_.Name -eq 'ngrok-tunnel' } | Remove-Job -Force -ErrorAction SilentlyContinue
try {
    $resp = Invoke-RestMethod -Uri 'http://localhost:4040/api/tunnels' -ErrorAction Stop
    Write-Host "  [ngrok] Stopping previous session..." -ForegroundColor Yellow
    # Stop via delete API
    foreach ($t in $resp.tunnels) {
        Invoke-RestMethod -Method Delete -Uri "http://localhost:4040$($t.uri)" -ErrorAction SilentlyContinue | Out-Null
    }
    Start-Sleep -Seconds 1
} catch {}

# ── 2. Build config args ──────────────────────────────────────────
$cfgArgs = @('start', '--all')
if (Test-Path $defaultCfg) {
    $cfgArgs += @('--config', $defaultCfg)   # has authtoken
}
$cfgArgs += @('--config', $configFile)        # has tunnel definitions

# ── 3. Start ngrok as a PowerShell background job ─────────────────
Write-Host "  [ngrok] Starting tunnel on port 3000..." -ForegroundColor White
$ngrokJob = Start-Job -Name 'ngrok-tunnel' -ScriptBlock {
    param([string[]]$args_)
    & ngrok @args_
} -ArgumentList (, $cfgArgs)

Write-Host "  [ngrok] Waiting for tunnel URL..." -ForegroundColor DarkGray

# ── 4. Poll ngrok API (max 20s) ───────────────────────────────────
$publicUrl = $null
for ($i = 0; $i -lt 20; $i++) {
    Start-Sleep -Seconds 1
    try {
        $resp = Invoke-RestMethod -Uri 'http://localhost:4040/api/tunnels' -ErrorAction Stop
        foreach ($t in $resp.tunnels) {
            if ($t.public_url -like 'https://*') {
                $publicUrl = $t.public_url
                break
            }
        }
        if ($publicUrl) { break }
    } catch { }
}

if (-not $publicUrl) {
    Write-Host ""
    Write-Host "  [ERROR] Tunnel did not start. Possible causes:" -ForegroundColor Red
    Write-Host "    • ngrok not authenticated: ngrok config add-authtoken <token>" -ForegroundColor Yellow
    Write-Host "    • ngrok already running on another terminal" -ForegroundColor Yellow
    Write-Host "    • Check: http://localhost:4040" -ForegroundColor DarkGray
    # Print any job output for debugging
    Start-Sleep -Seconds 1
    $out = Receive-Job -Job $ngrokJob -ErrorAction SilentlyContinue
    if ($out) { Write-Host "  ngrok output: $out" -ForegroundColor DarkGray }
    Remove-Job -Job $ngrokJob -Force -ErrorAction SilentlyContinue
    exit 1
}

Write-Host "  [ngrok] Tunnel online ✓  →  $publicUrl" -ForegroundColor Green
Write-Host ""

# ── 5. Patch frontend/.env.local ─────────────────────────────────
Write-Host "  [env] Patching frontend/.env.local..." -ForegroundColor White
$fe = Get-Content $frontendEnv -Raw -Encoding utf8

# Update or append NEXT_PUBLIC_APP_URL (used in invite email links)
if ($fe -match 'NEXT_PUBLIC_APP_URL=') {
    $fe = $fe -replace 'NEXT_PUBLIC_APP_URL=.*', "NEXT_PUBLIC_APP_URL=$publicUrl"
} else {
    $fe = $fe.TrimEnd() + "`nNEXT_PUBLIC_APP_URL=$publicUrl`n"
}

[System.IO.File]::WriteAllText($frontendEnv, $fe, [System.Text.Encoding]::UTF8)

# ── 6. Patch backend/.env ─────────────────────────────────────────
Write-Host "  [env] Patching backend/.env..." -ForegroundColor White
$be = Get-Content $backendEnv -Raw -Encoding utf8

# Update CLIENT_URL (used for CORS allow-list)
if ($be -match 'CLIENT_URL=') {
    $be = $be -replace 'CLIENT_URL=.*', "CLIENT_URL=$publicUrl"
} else {
    $be = $be.TrimEnd() + "`nCLIENT_URL=$publicUrl`n"
}

[System.IO.File]::WriteAllText($backendEnv, $be, [System.Text.Encoding]::UTF8)

Write-Host "  [env] .env files updated ✓" -ForegroundColor Green

# ── 7. Print summary ──────────────────────────────────────────────
Write-Host ""
Write-Host "  ══════════════════════════════════════" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  Share this link:" -ForegroundColor White
Write-Host "  $publicUrl" -ForegroundColor Green
Write-Host ""
Write-Host "  ══════════════════════════════════════" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  Next steps:" -ForegroundColor White
Write-Host "   1. Start the backend  :  cd backend   ; npm run dev" -ForegroundColor DarkGray
Write-Host "   2. Start the frontend :  cd frontend  ; npm run dev" -ForegroundColor DarkGray
Write-Host "   3. ngrok dashboard    :  http://localhost:4040" -ForegroundColor DarkGray
Write-Host ""
Write-Host "  Keep this window open — closing it stops the tunnel." -ForegroundColor DarkGray
Write-Host ""

# ── 8. Keep running (tunnel lives as long as this script runs) ────
Write-Host "  [ngrok] Tunnel active. Press Ctrl+C to stop." -ForegroundColor DarkGray
try {
    Wait-Job -Job $ngrokJob | Out-Null
} catch {
    # Ctrl+C received
} finally {
    Remove-Job -Job $ngrokJob -Force -ErrorAction SilentlyContinue
    Write-Host ""
    Write-Host "  [ngrok] Tunnel stopped." -ForegroundColor Yellow
}
