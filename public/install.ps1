# Logic Super Intelligence CLI Installer (Windows PowerShell)
# Logic Intelligence Technologies — https://www.logicintelligencetechnologies.in
$ErrorActionPreference = "Stop"

$BaseUrl = if ($env:LOGIC_INSTALL_BASE_URL) { $env:LOGIC_INSTALL_BASE_URL } else { "https://www.logicintelligencetechnologies.in" }
$TarballUrl = "$BaseUrl/downloads/logic-cli.tgz"
$ShaUrl = "$BaseUrl/downloads/logic-cli.tgz.sha256"

Write-Host "Installing Logic Super Intelligence CLI on Windows..." -ForegroundColor Cyan

if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
  Write-Error "Node.js (>= 20) is required. Install from https://nodejs.org/ or run: winget install OpenJS.NodeJS.LTS"
}

$NodeMajor = [int](& node -p "process.versions.node.split('.')[0]")
if ($NodeMajor -lt 20) {
  Write-Error "Node.js >= 20 is required (detected $(& node -v))."
}

if (-not (Get-Command npm -ErrorAction SilentlyContinue)) {
  Write-Error "npm was not found alongside Node.js."
}

$TmpDir = Join-Path ([System.IO.Path]::GetTempPath()) ("logic-cli-" + [System.Guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Force -Path $TmpDir | Out-Null

try {
  $TgzPath = Join-Path $TmpDir "logic-cli.tgz"
  $ShaPath = Join-Path $TmpDir "logic-cli.tgz.sha256"

  Write-Host "Downloading verified package from $TarballUrl..."
  Invoke-WebRequest -UseBasicParsing -Uri $TarballUrl -OutFile $TgzPath
  Invoke-WebRequest -UseBasicParsing -Uri $ShaUrl -OutFile $ShaPath

  $ExpectedSha = ((Get-Content -Raw $ShaPath).Trim() -split "\s+")[0].ToLowerInvariant()
  $ActualSha = (Get-FileHash -Path $TgzPath -Algorithm SHA256).Hash.ToLowerInvariant()

  if ($ActualSha -ne $ExpectedSha) {
    Write-Error "SHA-256 checksum mismatch. Expected $ExpectedSha, got $ActualSha."
  }
  Write-Host "SHA-256 checksum verified." -ForegroundColor Green

  & npm install -g $TgzPath
  if ($LASTEXITCODE -ne 0) {
    Write-Error "npm install failed. You can also run: npx -y $TarballUrl login"
  }

  Write-Host ""
  Write-Host "Installed! Run 'logic login' to authenticate or 'logic --help'." -ForegroundColor Green
}
finally {
  if (Test-Path $TmpDir) {
    Remove-Item -Recurse -Force $TmpDir
  }
}
