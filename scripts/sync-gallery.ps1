# 无限回廊 · 角色图鉴立绘同步脚本
# 把本地源图目录增量压缩为 images/（原分辨率 JPG Q88）+ thumbs/（最长边 420px JPG Q80），
# 同步删除源目录已移除的旧图，并在图床仓库自动 git commit（加 -Push 则顺手 push）。
#
# 用法：
#   powershell -ExecutionPolicy Bypass -File scripts/sync-gallery.ps1
#   powershell -ExecutionPolicy Bypass -File scripts/sync-gallery.ps1 -Push
#   powershell -ExecutionPolicy Bypass -File scripts/sync-gallery.ps1 -SourceDir "其他目录" -RepoDir "图床仓库目录"

param(
  [string]$SourceDir = 'D:\zhuomian\无限回廊\封面图\无限回廊封面图',
  [string]$RepoDir = 'D:\zhuomian\无限回廊\封面图\wxhl-gallery-repo',
  [int]$FullQuality = 88,
  [int]$ThumbQuality = 80,
  [int]$ThumbMaxSide = 420,
  [switch]$Force,
  [switch]$Push
)

Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $SourceDir)) {
  throw "源立绘目录不存在：$SourceDir"
}
if (-not (Test-Path -LiteralPath (Join-Path $RepoDir '.git'))) {
  throw "图床 Git 仓库不存在：$RepoDir"
}

Add-Type -AssemblyName System.Drawing

$jpegCodec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() |
  Where-Object { $_.MimeType -eq 'image/jpeg' } |
  Select-Object -First 1

function Save-Jpeg {
  param(
    [System.Drawing.Image]$Image,
    [string]$OutPath,
    [int]$Quality
  )
  $ep = New-Object System.Drawing.Imaging.EncoderParameters(1)
  $ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter(
    [System.Drawing.Imaging.Encoder]::Quality,
    [long]$Quality
  )
  $Image.Save($OutPath, $jpegCodec, $ep)
  $ep.Dispose()
}

function Convert-Portrait {
  param(
    [string]$InFile,
    [string]$FullOut,
    [string]$ThumbOut
  )
  $src = [System.Drawing.Image]::FromFile($InFile)
  try {
    # 原分辨率白底转 JPG（避免透明 PNG 转 JPG 变黑底）
    $fullBmp = New-Object System.Drawing.Bitmap($src.Width, $src.Height)
    try {
      $g = [System.Drawing.Graphics]::FromImage($fullBmp)
      try {
        $g.Clear([System.Drawing.Color]::White)
        $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g.DrawImage($src, 0, 0, $src.Width, $src.Height)
      } finally { $g.Dispose() }
      Save-Jpeg -Image $fullBmp -OutPath $FullOut -Quality $FullQuality
    } finally { $fullBmp.Dispose() }

    # 缩略图（最长边 <= ThumbMaxSide）
    $scale = [Math]::Min(1.0, [double]$ThumbMaxSide / [double][Math]::Max($src.Width, $src.Height))
    $tw = [Math]::Max(1, [int][Math]::Round($src.Width * $scale))
    $th = [Math]::Max(1, [int][Math]::Round($src.Height * $scale))
    $thumbBmp = New-Object System.Drawing.Bitmap($tw, $th)
    try {
      $g2 = [System.Drawing.Graphics]::FromImage($thumbBmp)
      try {
        $g2.Clear([System.Drawing.Color]::White)
        $g2.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
        $g2.SmoothingMode = [System.Drawing.Drawing2D.SmoothingMode]::HighQuality
        $g2.PixelOffsetMode = [System.Drawing.Drawing2D.PixelOffsetMode]::HighQuality
        $g2.DrawImage($src, 0, 0, $tw, $th)
      } finally { $g2.Dispose() }
      Save-Jpeg -Image $thumbBmp -OutPath $ThumbOut -Quality $ThumbQuality
    } finally { $thumbBmp.Dispose() }
  } finally {
    $src.Dispose()
  }
}

$imagesDir = Join-Path $RepoDir 'images'
$thumbsDir = Join-Path $RepoDir 'thumbs'
New-Item -ItemType Directory -Force -Path $imagesDir | Out-Null
New-Item -ItemType Directory -Force -Path $thumbsDir | Out-Null

$imgExtRegex = '\.(png|jpe?g|webp|gif|bmp)$'
$sourceFiles = Get-ChildItem -LiteralPath $SourceDir -File -Recurse | Where-Object { $_.Name -match $imgExtRegex }

# 检查同名不同扩展名冲突（如 雪莉-1.png 与 雪莉-1.jpg）
$seenStems = @{}
foreach ($f in $sourceFiles) {
  $stem = [System.IO.Path]::GetFileNameWithoutExtension($f.Name)
  if ($seenStems.ContainsKey($stem)) {
    throw "发现同名冲突：$($seenStems[$stem]) 与 $($f.Name)，请保留其中一张后重试。"
  }
  $seenStems[$stem] = $f.Name
}

$expectedNames = New-Object 'System.Collections.Generic.HashSet[string]' ([System.StringComparer]::OrdinalIgnoreCase)
$converted = 0
$skipped = 0
$removed = 0

foreach ($f in $sourceFiles) {
  $stem = [System.IO.Path]::GetFileNameWithoutExtension($f.Name)
  $outName = "$stem.jpg"
  [void]$expectedNames.Add($outName)

  $fullPath = Join-Path $imagesDir $outName
  $thumbPath = Join-Path $thumbsDir $outName

  $needConvert = $Force.IsPresent -or (-not (Test-Path -LiteralPath $fullPath)) -or (-not (Test-Path -LiteralPath $thumbPath))
  if (-not $needConvert) {
    $fullTime = (Get-Item -LiteralPath $fullPath).LastWriteTimeUtc
    if ($f.LastWriteTimeUtc -gt $fullTime) {
      $needConvert = $true
    }
  }

  if ($needConvert) {
    Convert-Portrait -InFile $f.FullName -FullOut $fullPath -ThumbOut $thumbPath
    $converted++
    Write-Host "  [+] $outName"
  } else {
    $skipped++
  }
}

# 清理源目录已删除的旧图
foreach ($dir in @($imagesDir, $thumbsDir)) {
  Get-ChildItem -LiteralPath $dir -File | ForEach-Object {
    if (-not $expectedNames.Contains($_.Name)) {
      Remove-Item -LiteralPath $_.FullName -Force
      $removed++
      Write-Host "  [-] $($_.Directory.Name)/$($_.Name)"
    }
  }
}

Write-Host "`n同步完成：新转/更新 $converted 张，跳过未改 $skipped 张，清理 $removed 个文件。"

# 检查 Git 变更并提交
Push-Location -LiteralPath $RepoDir
try {
  $status = git status --porcelain
  if (-not $status) {
    Write-Host '图床仓库无文件变化，无需提交。'
    return
  }
  git add images thumbs
  $msg = "chore: 同步立绘（更新 $converted 张 / 清理 $removed 项，共 $($sourceFiles.Count) 张）"
  git commit -m $msg
  if (-not $?) { throw 'git commit 失败' }
  if ($Push) {
    git push origin main
    if (-not $?) { throw 'git push 失败' }
    Write-Host '已推送到 GitHub，最迟 10 分钟后手机图鉴自动更新。'
  } else {
    Write-Host "`n已本地提交。确认无误后在 $RepoDir 执行：`n  git push origin main"
  }
} finally {
  Pop-Location
}
