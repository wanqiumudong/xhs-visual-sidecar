param(
  [string]$Version = ""
)

$ErrorActionPreference = "Stop"
$repoRoot = Resolve-Path (Join-Path $PSScriptRoot "..")
$packageJsonPath = Join-Path $repoRoot "package.json"
$packageJson = Get-Content -LiteralPath $packageJsonPath -Raw | ConvertFrom-Json

if ([string]::IsNullOrWhiteSpace($Version)) {
  $Version = $packageJson.version
}

$distDir = Join-Path $repoRoot "dist"
$stageDir = Join-Path $distDir "xhs-visual-sidecar-v$Version"
$zipPath = Join-Path $distDir "xhs-visual-sidecar-v$Version.zip"

if (Test-Path -LiteralPath $stageDir) {
  Remove-Item -LiteralPath $stageDir -Recurse -Force
}
New-Item -ItemType Directory -Force -Path $stageDir | Out-Null

$include = @(
  "src",
  "scripts",
  "docs",
  "examples",
  "package.json",
  "package-lock.json",
  "README.md",
  "CHANGELOG.md",
  "LICENSE"
)

foreach ($item in $include) {
  $source = Join-Path $repoRoot $item
  if (Test-Path -LiteralPath $source) {
    Copy-Item -LiteralPath $source -Destination $stageDir -Recurse -Force
  }
}

if (Test-Path -LiteralPath $zipPath) {
  Remove-Item -LiteralPath $zipPath -Force
}
Compress-Archive -Path (Join-Path $stageDir "*") -DestinationPath $zipPath -Force

[pscustomobject]@{
  ok = $true
  version = $Version
  zipPath = $zipPath
} | ConvertTo-Json -Compress
