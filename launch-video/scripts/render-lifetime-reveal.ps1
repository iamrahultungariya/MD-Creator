param(
    [int]$Concurrency = 3
)

$ErrorActionPreference = "Stop"

$CompId = "WriterMDLifetimeReveal"
$TotalFrames = 3240
$ChunkSize = 270
$BundleDir = "build"
$OutDir = "out/chunks-lifetime-reveal"
$FinalOut = "out/writermd-lifetime-reveal-1080p60.mp4"

# Use system ffmpeg if available, otherwise fall back to Remotion's bundled binary
$FfmpegCmd = Get-Command ffmpeg -ErrorAction SilentlyContinue | Select-Object -ExpandProperty Source -First 1
if (-not $FfmpegCmd) {
    $BundledFfmpeg = Get-ChildItem "node_modules/@remotion" -Recurse -Filter "ffmpeg.exe" -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName -First 1
    if (-not $BundledFfmpeg) {
        Write-Error "ffmpeg not found in PATH or inside node_modules/@remotion."
        exit 1
    }
    $FfmpegCmd = $BundledFfmpeg
}

Write-Host "Bundling Remotion project into '$BundleDir'..." -ForegroundColor Yellow
npx remotion bundle src/index.ts --out-dir $BundleDir
if ($LASTEXITCODE -ne 0) { exit 1 }

New-Item -ItemType Directory -Force -Path $OutDir | Out-Null
$ListFile = "$OutDir/concat.txt"
$ChunkEntries = @()

$ChunkIndex = 1
for ($Start = 0; $Start -lt $TotalFrames; $Start += $ChunkSize) {
    $End = [Math]::Min($Start + $ChunkSize - 1, $TotalFrames - 1)
    $ChunkName = ("chunk-{0:D2}.mp4" -f $ChunkIndex)
    $ChunkPath = "$OutDir/$ChunkName"

    if (Test-Path $ChunkPath) {
        Write-Host "Skipping Chunk $ChunkIndex (already exists): $ChunkName" -ForegroundColor DarkGray
    } else {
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
    }

    $ChunkEntries += "file '$ChunkName'"
    $ChunkIndex++
}

$ChunkEntries | Set-Content -Path $ListFile -Encoding ASCII

Write-Host "Stitching all chunks into $FinalOut using $FfmpegCmd ..." -ForegroundColor Green
& $FfmpegCmd -y -f concat -safe 0 -i $ListFile -c:v copy -c:a aac -b:a 192k $FinalOut

if ($LASTEXITCODE -eq 0) {
    Write-Host "Done! Final video saved to $FinalOut" -ForegroundColor Green
} else {
    Write-Error "FFmpeg stitching failed."
    exit 1
}
