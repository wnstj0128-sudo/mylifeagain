param(
    [string]$UnityPath = "C:\Program Files\Unity\Hub\Editor\6000.5.6f1\Editor\Unity.exe",
    [switch]$SkipTests,
    [switch]$SkipBuild
)

$ErrorActionPreference = "Stop"
$projectRoot = Split-Path -Parent $PSScriptRoot
$unityProject = Join-Path $projectRoot "apps\unity"
$artifacts = Join-Path $unityProject "artifacts"
New-Item -ItemType Directory -Force -Path $artifacts | Out-Null

if (-not (Test-Path -LiteralPath $UnityPath)) {
    throw "Unity Editor를 찾을 수 없습니다: $UnityPath"
}

function Invoke-UnityStep {
    param([string]$Name, [string[]]$Arguments)
    Write-Host "[Unity] $Name"
    $process = Start-Process -FilePath $UnityPath -ArgumentList $Arguments -PassThru -Wait -WindowStyle Hidden
    if ($process.ExitCode -ne 0) {
        throw "$Name 실패 (exit $($process.ExitCode)). artifacts 로그를 확인하세요."
    }
}

Invoke-UnityStep "compile + prepare" @(
    "-batchmode", "-nographics", "-quit",
    "-projectPath", $unityProject,
    "-executeMethod", "SecondLife.UnityClient.Editor.BuildTools.CompileAndPrepare",
    "-logFile", (Join-Path $artifacts "unity-compile.log")
)

if (-not $SkipTests) {
    Invoke-UnityStep "EditMode tests" @(
        "-batchmode", "-nographics",
        "-projectPath", $unityProject,
        "-runTests", "-testPlatform", "EditMode",
        "-testResults", (Join-Path $artifacts "unity-test-results.xml"),
        "-logFile", (Join-Path $artifacts "unity-tests.log")
    )
}

if (-not $SkipBuild) {
    Invoke-UnityStep "Windows x64 build" @(
        "-batchmode", "-nographics", "-quit",
        "-projectPath", $unityProject,
        "-executeMethod", "SecondLife.UnityClient.Editor.BuildTools.BuildWindows",
        "-logFile", (Join-Path $artifacts "unity-build.log")
    )
}

Write-Host "Unity 검증 완료: $artifacts"
