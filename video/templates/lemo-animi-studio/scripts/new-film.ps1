param(
    [switch]$ListStyles,
    [switch]$Interactive,
    [string]$Name = "my-film",
    [ValidateSet("clay", "papercraft", "tin", "felt", "cardboard", "wood", "crochet", "fabric")]
    [string]$Style = "clay",
    [int]$Dur = 40,
    [ValidateSet("landscape", "portrait", "square")]
    [string]$Size = "landscape",
    [ValidateSet("zh", "en")]
    [string]$Lang = "zh",
    [string]$OutputDir = ""
)

$ErrorActionPreference = "Stop"
$env:PYTHONUTF8 = "1"
$env:PYTHONIOENCODING = "utf-8"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")
$ScriptsDir = Join-Path $RepoRoot ".agents\skills\lemo-animi\scripts"
$ValidStyles = @("clay", "papercraft", "tin", "felt", "cardboard", "wood", "crochet", "fabric")
$ValidSizes = @("landscape", "portrait", "square")

if ($ListStyles) {
    & python -X utf8 (Join-Path $ScriptsDir "animi.py") styles --lang $Lang
    exit $LASTEXITCODE
}

if ($Interactive) {
    Write-Host "=================================================="
    Write-Host "  Lemo-Animi 定格动画影片工程初始化向导"
    Write-Host "=================================================="
    Write-Host ""
    Write-Host "可选风格列表："
    & python -X utf8 (Join-Path $ScriptsDir "animi.py") styles --lang zh
    if ($LASTEXITCODE -ne 0) {
        Write-Error "读取风格列表失败，请确认本机已安装 Python 3.11-3.13。"
        exit $LASTEXITCODE
    }

    Write-Host ""
    $inStyle = Read-Host "1. 请输入风格 ID [clay/papercraft/tin/felt/cardboard/wood/crochet/fabric] (默认 clay)"
    if (-not [string]::IsNullOrWhiteSpace($inStyle)) {
        if ($ValidStyles -notcontains $inStyle.Trim()) {
            Write-Error "无效风格 ID: $inStyle"
            exit 1
        }
        $Style = $inStyle.Trim()
    }

    $inName = Read-Host "2. 请输入影片短名称 (默认 my-film)"
    if (-not [string]::IsNullOrWhiteSpace($inName)) { $Name = $inName.Trim() }

    $inDur = Read-Host "3. 请输入时长/秒 [20-120] (默认 40)"
    if (-not [string]::IsNullOrWhiteSpace($inDur)) { $Dur = [int]$inDur.Trim() }

    $inSize = Read-Host "4. 请输入画幅 [landscape/portrait/square] (默认 landscape)"
    if (-not [string]::IsNullOrWhiteSpace($inSize)) {
        if ($ValidSizes -notcontains $inSize.Trim()) {
            Write-Error "无效画幅: $inSize"
            exit 1
        }
        $Size = $inSize.Trim()
    }

    $defaultOut = Join-Path $env:TEMP ("lemo-animi-films\" + $Name)
    $inOut = Read-Host "5. 请输入仓库外输出目录 (直接回车默认 $defaultOut)"
    if (-not [string]::IsNullOrWhiteSpace($inOut)) {
        $OutputDir = $inOut.Trim()
    } else {
        $OutputDir = $defaultOut
    }
    Write-Host ""
}

if ([string]::IsNullOrWhiteSpace($OutputDir)) {
    $OutputDir = Join-Path $env:TEMP ("lemo-animi-films\" + $Name)
}

Write-Host "正在初始化 lemo-animi 影片工程：$OutputDir"
& python -X utf8 (Join-Path $ScriptsDir "init_film.py") $OutputDir --style $Style --dur $Dur --size $Size --name $Name --lang $Lang
if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "[完成] 影片工程已创建：$OutputDir"
}
exit $LASTEXITCODE
