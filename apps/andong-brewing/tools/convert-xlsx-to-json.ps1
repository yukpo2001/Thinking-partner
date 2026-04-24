param(
  [Parameter(Mandatory = $true)]
  [string]$InputXlsx,

  [string]$OutputJson = "",

  [switch]$BuildAppBundle
)

$ErrorActionPreference = "Stop"

$workspace = Split-Path -Parent $PSScriptRoot
$python = "C:\Users\yukpo\.cache\codex-runtimes\codex-primary-runtime\dependencies\python\python.exe"
$extractScriptPath = Join-Path $PSScriptRoot "extract_brewing_sheet.py"
$bundleScriptPath = Join-Path $PSScriptRoot "build_import_bundle.py"
$historyScriptPath = Join-Path $PSScriptRoot "update_import_history.py"

if (-not (Test-Path -LiteralPath $InputXlsx)) {
  throw "Input workbook not found: $InputXlsx"
}

if ([string]::IsNullOrWhiteSpace($OutputJson)) {
  $baseName = [System.IO.Path]::GetFileNameWithoutExtension($InputXlsx)
  $outputDir = Join-Path $workspace "imports"
  New-Item -ItemType Directory -Force -Path $outputDir | Out-Null
  $OutputJson = Join-Path $outputDir ($baseName + ".json")
}

& $python $extractScriptPath $InputXlsx $OutputJson
Write-Output "JSON ready: $OutputJson"

if ($BuildAppBundle) {
  $bundleOutput = Join-Path $workspace "imports\latest-import.js"
  $historyOutput = Join-Path $workspace "imports\import-history.js"
  $label = [System.IO.Path]::GetFileNameWithoutExtension($InputXlsx)
  & $python $bundleScriptPath $OutputJson $bundleOutput $label
  & $python $historyScriptPath $OutputJson $bundleOutput $historyOutput
  Write-Output "App bundle ready: $bundleOutput"
  Write-Output "Import history ready: $historyOutput"
}
