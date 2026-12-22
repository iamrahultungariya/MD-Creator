$ErrorActionPreference = "Stop"

$BundleDir = "build"
$OutDir = "out/checks-lifetime"
New-Item -ItemType Directory -Force -Path $OutDir | Out-Null

Write-Host "Bundling for QA stills..." -ForegroundColor Yellow
npx remotion bundle src/index.ts --out-dir $BundleDir
if ($LASTEXITCODE -ne 0) { exit 1 }

$Shots = @(
    @{ Name = "l1-intro.png"; Frame = 90 },
    @{ Name = "l2-hero.png"; Frame = 340 },
    @{ Name = "l3-export-docx.png"; Frame = 985 },
    @{ Name = "l4-cloud-sync.png"; Frame = 1585 },
    @{ Name = "l5-publish-locked.png"; Frame = 2095 },
    @{ Name = "l6-publish-unlocked.png"; Frame = 2230 },
    @{ Name = "l7-history-diff.png"; Frame = 2735 },
    @{ Name = "l8-close.png"; Frame = 3120 }
)

foreach ($s in $Shots) {
    $OutFile = "$OutDir/$($s.Name)"
    Write-Host "Capturing $($s.Name) @ frame $($s.Frame)..." -ForegroundColor Cyan
    npx remotion still $BundleDir WriterMDLifetimeReveal $OutFile --frame=$($s.Frame)
    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed capturing $($s.Name)"
        exit 1
    }
}

Write-Host "QA stills complete in $OutDir" -ForegroundColor Green
