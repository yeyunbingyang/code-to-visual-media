param(
    [switch]$ListStyles,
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
$RepoRoot = Resolve-Path (Join-Path $PSScriptRoot "..\..\..\..")
$ScriptsDir = Join-Path $RepoRoot ".agents\skills\lemo-animi\scripts"

if ($ListStyles) {
    & python (Join-Path $ScriptsDir "animi.py") styles --lang $Lang
    exit $LASTEXITCODE
}

if ([string]::IsNullOrWhiteSpace($OutputDir)) {
    $OutputDir = Join-Path $env:TEMP ("lemo-animi-films\" + $Name)
}

Write-Host "Initializing lemo-animi film workspace at: $OutputDir"
& python (Join-Path $ScriptsDir "init_film.py") $OutputDir --style $Style --dur $Dur --size $Size --name $Name --lang $Lang
exit $LASTEXITCODE
