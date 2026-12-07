param(
    [string]$SourceDir = 'X:\ToolOrbit\modules\apps\public\model-Artcraft-3D-Studio\public\models\characters'
)

$ErrorActionPreference = 'Stop'
$targetDir = $PSScriptRoot

if (-not (Test-Path -LiteralPath $SourceDir)) {
    Write-Host "源目录不存在：$SourceDir" -ForegroundColor Red
    exit 1
}

$characters = @('businessman', 'chef', 'child', 'doctor', 'elderly-man', 'farmer', 'firefighter', 'man', 'nurse', 'woman')
$copied = 0

foreach ($name in $characters) {
    $srcGlb = Join-Path $SourceDir "$name\$name.glb"
    $dstDir = Join-Path $targetDir $name
    if (-not (Test-Path -LiteralPath $srcGlb)) {
        Write-Host "[跳过] 缺少 $srcGlb" -ForegroundColor Yellow
        continue
    }
    New-Item -ItemType Directory -Force -Path $dstDir | Out-Null
    Copy-Item -LiteralPath $srcGlb -Destination (Join-Path $dstDir "$name.glb") -Force
    $copied++
}

Write-Host "已复制 $copied / $($characters.Count) 个角色 GLB 到 $targetDir" -ForegroundColor Green
