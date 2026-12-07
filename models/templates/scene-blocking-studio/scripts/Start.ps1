param(
    [ValidateSet('run', 'check', 'setup', 'build')]
    [string]$Action = 'run',
    [string]$ConfirmAction = ''
)

$ErrorActionPreference = 'Stop'
$templateRoot = Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $templateRoot

function Resolve-CharactersRoot {
    if ($env:CHARACTERS_DIR) { return $env:CHARACTERS_DIR }
    return [System.IO.Path]::GetFullPath((Join-Path $templateRoot '..\..\assets\grab3d-characters'))
}

function Test-Environment {
    $node = Get-Command node -ErrorAction SilentlyContinue
    $npm = Get-Command npm -ErrorAction SilentlyContinue
    if (-not $node -or -not $npm) {
        Write-Host '缺少 Node.js 或 npm。请先安装 Node.js 20.19+ 或 22.12+。' -ForegroundColor Red
        return $false
    }
    $version = (& node --version).Trim()
    Write-Host "Node.js: $version"
    Write-Host "npm: $((& npm --version).Trim())"
    if ($version -notmatch '^v(?<major>\d+)\.(?<minor>\d+)\.') {
        Write-Host '无法解析 Node.js 版本，请安装受支持的 Node.js。' -ForegroundColor Red
        return $false
    }
    $major = [int]$Matches.major
    $minor = [int]$Matches.minor
    $supported = ($major -ge 24) -or ($major -eq 22 -and $minor -ge 12) -or ($major -eq 20 -and $minor -ge 19)
    if (-not $supported) {
        Write-Host '需要 Node.js 20.19+、22.12+ 或 24+。' -ForegroundColor Red
        return $false
    }
    $charactersRoot = Resolve-CharactersRoot
    $glbCount = if (Test-Path -LiteralPath $charactersRoot) {
        (Get-ChildItem -LiteralPath $charactersRoot -Recurse -Filter '*.glb' -ErrorAction SilentlyContinue | Measure-Object).Count
    } else { 0 }
    if ($glbCount -eq 0) {
        Write-Host "未在 $charactersRoot 找到角色 GLB 模型。请先按 models/assets/grab3d-characters/README.md 放入模型或设置 CHARACTERS_DIR。" -ForegroundColor Yellow
    } else {
        Write-Host "角色素材库: $charactersRoot ($glbCount 个 GLB)"
    }
    Write-Host "依赖: $(if (Test-Path -LiteralPath (Join-Path $templateRoot 'node_modules')) { '已安装' } else { '未安装' })"
    return $true
}

if (-not (Test-Environment)) { exit 1 }

switch ($Action) {
    'check' { exit 0 }
    'setup' {
        if ($ConfirmAction -ne 'INSTALL') {
            $ConfirmAction = Read-Host '输入 INSTALL 确认安装 npm 依赖'
        }
        if ($ConfirmAction -ne 'INSTALL') { Write-Host '已取消安装。'; exit 1 }
        & npm install
        exit $LASTEXITCODE
    }
    'build' {
        if (-not (Test-Path -LiteralPath (Join-Path $templateRoot 'node_modules'))) { Write-Host '请先运行 scripts\start.bat setup。' -ForegroundColor Red; exit 1 }
        & npm run build
        exit $LASTEXITCODE
    }
    'run' {
        if (-not (Test-Path -LiteralPath (Join-Path $templateRoot 'node_modules'))) { Write-Host '请先运行 scripts\start.bat setup。' -ForegroundColor Red; exit 1 }
        $port = if ($env:PORT) { $env:PORT } else { '8773' }
        Write-Host "正在启动：http://127.0.0.1:$port"
        & npm run dev
        exit $LASTEXITCODE
    }
}
