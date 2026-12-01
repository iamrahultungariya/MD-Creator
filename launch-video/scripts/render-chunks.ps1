$ErrorActionPreference = "Stop"

$CompId = "MDWriterLaunch"
$TotalFrames = 1800
$ChunkSize = 150
$Concurrency = 3
$BundleDir = "build"
$OutDir = "out/chunks"
$FinalOut = "out/md-writer-launch-1080p60.mp4"

Write-Host "Pre-bundling Remotion project once into '$BundleDir'..." -ForegroundColor Yellow
npx remotion bundle src/index.ts --out-dir $BundleDir
if ($LASTEXITCODE -ne 0) {
    Write-Error "Bundling failed."
    exit 1
}

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$ListFile = "$OutDir/concat.txt"
"" | Set-Content $ListFile

$ChunkIndex = 1
for ($Start = 0; $Start -lt $TotalFrames; $Start += $ChunkSize) {
    $End = [Math]::Min($Start + $ChunkSize - 1, $TotalFrames - 1)
    $ChunkName = ("chunk-{0:D2}.mp4" -f $ChunkIndex)
    $ChunkPath = "$OutDir/$ChunkName"

    Write-Host "Rendering Chunk $ChunkIndex : frames $Start-$End (concurrency=$Concurrency)..." -ForegroundColor Cyan
    npx remotion render $BundleDir $CompId $ChunkPath `
        --frames="$Start-$End" `
        --concurrency=$Concurrency `
        --codec=h264 `
        --crf=16 `
        --pixel-format=yuv420p

    if ($LASTEXITCODE -ne 0) {
        Write-Error "Failed rendering chunk $ChunkIndex ($Start-$End)"
        exit 1
    }

    "file '$ChunkName'" | Add-Content $ListFile
    $ChunkIndex++
}

Write-Host "Stitching all chunks into $FinalOut..." -ForegroundColor Green
ffmpeg -y -f concat -safe 0 -i $ListFile -c copy $FinalOut

if ($LASTEXITCODE -eq 0) {
    Write-Host "Done! Final video saved to $FinalOut" -ForegroundColor Green
} else {
    Write-Error "FFmpeg stitching failed."
    exit 1
}
