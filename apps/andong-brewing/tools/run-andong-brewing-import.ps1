param(
  [string]$InputXlsx = "",
  [string]$OutputJson = "",
  [string]$SearchRoot = "Z:\HDD1\HDD1\aleian",
  [switch]$GeneratePdfReport,
  [string]$OutputPdf = "",
  [switch]$GenerateCurrentPdfReport,
  [string]$OutputCurrentPdf = "",
  [switch]$ArchiveOutputs
)

$ErrorActionPreference = "Stop"

$convertScript = Join-Path $PSScriptRoot "convert-xlsx-to-json.ps1"
$pdfScript = Join-Path $PSScriptRoot "export-comparison-report-pdf.mjs"
$currentPdfScript = Join-Path $PSScriptRoot "export-current-report-pdf.mjs"
$node = "C:\Users\yukpo\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe"
$workspace = Split-Path -Parent $PSScriptRoot

function Resolve-OutputJsonPath {
  param(
    [string]$WorkbookPath,
    [string]$JsonPath
  )

  if (-not [string]::IsNullOrWhiteSpace($JsonPath)) {
    return $JsonPath
  }

  $baseName = [System.IO.Path]::GetFileNameWithoutExtension($WorkbookPath)
  return Join-Path $workspace "imports\$baseName.json"
}

function Get-MonthLabelFromJson {
  param(
    [string]$JsonPath
  )

  if (-not (Test-Path -LiteralPath $JsonPath)) {
    return ""
  }

  try {
    $rawJson = Get-Content -LiteralPath $JsonPath -Raw
    $payload = $rawJson | ConvertFrom-Json
    if ($payload -and -not [string]::IsNullOrWhiteSpace([string]$payload.monthLabel)) {
      return [string]$payload.monthLabel
    }

    $match = [regex]::Match($rawJson, '"monthLabel"\s*:\s*"(?<month>[^"]+)"')
    if ($match.Success) {
      return $match.Groups["month"].Value
    }

    return ""
  } catch {
    try {
      $rawJson = Get-Content -LiteralPath $JsonPath -Raw
      $match = [regex]::Match($rawJson, '"monthLabel"\s*:\s*"(?<month>[^"]+)"')
      if ($match.Success) {
        return $match.Groups["month"].Value
      }
    } catch {
    }
    return ""
  }
}

function Save-ArchiveArtifacts {
  param(
    [string]$WorkbookPath,
    [string]$JsonPath,
    [string]$PdfPath,
    [string]$CurrentPdfPath
  )

  $monthLabel = Get-MonthLabelFromJson -JsonPath $JsonPath
  if ([string]::IsNullOrWhiteSpace($monthLabel)) {
    $monthLabel = "unknown-month"
  }

  $archiveRoot = Join-Path $workspace "archive"
  $archiveDir = Join-Path $archiveRoot $monthLabel
  New-Item -ItemType Directory -Force -Path $archiveDir | Out-Null

  if (Test-Path -LiteralPath $JsonPath) {
    Copy-Item -LiteralPath $JsonPath -Destination (Join-Path $archiveDir ([System.IO.Path]::GetFileName($JsonPath))) -Force
  }

  if (-not [string]::IsNullOrWhiteSpace($PdfPath) -and (Test-Path -LiteralPath $PdfPath)) {
    Copy-Item -LiteralPath $PdfPath -Destination (Join-Path $archiveDir ([System.IO.Path]::GetFileName($PdfPath))) -Force
  }

   if (-not [string]::IsNullOrWhiteSpace($CurrentPdfPath) -and (Test-Path -LiteralPath $CurrentPdfPath)) {
    Copy-Item -LiteralPath $CurrentPdfPath -Destination (Join-Path $archiveDir ([System.IO.Path]::GetFileName($CurrentPdfPath))) -Force
  }

  $manifestPath = Join-Path $archiveDir "archive-manifest.txt"
  @(
    "monthLabel=$monthLabel"
    "sourceWorkbook=$WorkbookPath"
    "json=$(if (Test-Path -LiteralPath $JsonPath) { $JsonPath } else { '' })"
    "pdf=$(if (-not [string]::IsNullOrWhiteSpace($PdfPath) -and (Test-Path -LiteralPath $PdfPath)) { $PdfPath } else { '' })"
    "currentPdf=$(if (-not [string]::IsNullOrWhiteSpace($CurrentPdfPath) -and (Test-Path -LiteralPath $CurrentPdfPath)) { $CurrentPdfPath } else { '' })"
    "archivedAt=$(Get-Date -Format s)"
  ) | Set-Content -LiteralPath $manifestPath -Encoding UTF8

  Write-Output "Archive ready: $archiveDir"
}

function Resolve-DefaultWorkbook {
  param(
    [string]$RootPath
  )

  if (-not (Test-Path -LiteralPath $RootPath)) {
    throw "Search root not found: $RootPath"
  }

  $candidate = Get-ChildItem -LiteralPath $RootPath -Recurse -Filter '*.xlsx' |
    Where-Object { $_.Name -like '2025*9*.xlsx' -or $_.Name -like '2025*09*.xlsx' } |
    Sort-Object LastWriteTime -Descending |
    Select-Object -First 1

  if (-not $candidate) {
    throw "No matching workbook found under: $RootPath"
  }

  return $candidate.FullName
}

if ([string]::IsNullOrWhiteSpace($InputXlsx)) {
  $InputXlsx = Resolve-DefaultWorkbook -RootPath $SearchRoot
}

if (-not (Test-Path -LiteralPath $InputXlsx)) {
  throw "Input workbook not found: $InputXlsx"
}

$params = @{
  InputXlsx = $InputXlsx
  BuildAppBundle = $true
}

if (-not [string]::IsNullOrWhiteSpace($OutputJson)) {
  $params.OutputJson = $OutputJson
}

Write-Output "Using workbook: $InputXlsx"
& $convertScript @params

$resolvedJsonPath = Resolve-OutputJsonPath -WorkbookPath $InputXlsx -JsonPath $OutputJson

if ($GeneratePdfReport) {
  if ([string]::IsNullOrWhiteSpace($OutputPdf)) {
    $defaultPdfName = "{0}-comparison-report.pdf" -f [System.IO.Path]::GetFileNameWithoutExtension($InputXlsx)
    $OutputPdf = Join-Path $workspace ".tmp\$defaultPdfName"
  }

  Write-Output "Generating PDF report: $OutputPdf"
  & $node $pdfScript $OutputPdf
}

if ($GenerateCurrentPdfReport) {
  if ([string]::IsNullOrWhiteSpace($OutputCurrentPdf)) {
    $defaultCurrentPdfName = "{0}-current-report.pdf" -f [System.IO.Path]::GetFileNameWithoutExtension($InputXlsx)
    $OutputCurrentPdf = Join-Path $workspace ".tmp\$defaultCurrentPdfName"
  }

  Write-Output "Generating current month PDF report: $OutputCurrentPdf"
  & $node $currentPdfScript $OutputCurrentPdf
}

if ($ArchiveOutputs) {
  Save-ArchiveArtifacts -WorkbookPath $InputXlsx -JsonPath $resolvedJsonPath -PdfPath $OutputPdf -CurrentPdfPath $OutputCurrentPdf
}
