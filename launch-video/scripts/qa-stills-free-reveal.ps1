$ErrorActionPreference = "Stop"

$CompId = "WriterMDFreeReveal"
$OutDir = "out/qa-stills"
$BundleDir = "build"

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

Write-Host "Bundling Remotion project..." -ForegroundColor Yellow
npx remotion bundle src/index.ts --out-dir $BundleDir
if ($LASTEXITCODE -ne 0) { exit 1 }

$Frames = @(
  @{ Name = "01-intro";       Frame = 90   },
  @{ Name = "02-hero";        Frame = 372  },
  @{ Name = "03-mimo-diff";   Frame = 818  },
  @{ Name = "04-editor-slash";Frame = 1100 },
  @{ Name = "05-editor-split";Frame = 1540 },
  @{ Name = "06-export-modal";Frame = 1853 },
  @{ Name = "07-mcp-approve"; Frame = 2501 },
  @{ Name = "08-close";       Frame = 3040 }
)

foreach ($f in $Frames) {
  $Path = "$OutDir/$($f.Name).png"
  Write-Host "Still: $($f.Name) (frame $($f.Frame))..." -ForegroundColor Cyan
  npx remotion still $BundleDir $CompId $Path --frame=$($f.Frame) --scale=0.5
  if ($LASTEXITCODE -ne 0) { exit 1 }
}

Write-Host "Tiling 4x2 QA contact sheet..." -ForegroundColor Green
ffmpeg -y `
  -i "$OutDir/01-intro.png" `
  -i "$OutDir/02-hero.png" `
  -i "$OutDir/03-mimo-diff.png" `
  -i "$OutDir/04-editor-slash.png" `
  -i "$OutDir/05-editor-split.png" `
  -i "$OutDir/06-export-modal.png" `
  -i "$OutDir/07-mcp-approve.png" `
  -i "$OutDir/08-close.png" `
  -filter_complex "[0:v][1:v][2:v][3:v]hstack=inputs=4[top];[4:v][5:v][6:v][7:v]hstack=inputs=4[bot];[top][bot]vstack=inputs=2" `
  "out/qa-contact-sheet.png"

Write-Host "Contact sheet ready: out/qa-contact-sheet.png" -ForegroundColor Green
