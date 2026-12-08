$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
if (-not (Get-Command docker -ErrorAction SilentlyContinue)) { throw 'Docker Desktop is required. Install and start Docker first.' }
docker build -t watad-executive-local .
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
Write-Host 'Open http://127.0.0.1:10000 after server starts.'
docker run --rm -p 127.0.0.1:10000:10000 watad-executive-local
