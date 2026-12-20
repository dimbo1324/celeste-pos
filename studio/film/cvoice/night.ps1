# The whole voice-over, unattended: missing takes, judging, up to two rounds of extra takes for the lines that
# were not word-perfect or sound weak, then the voiced film. Run it again after any interruption: it continues.
#
#   $env:CELESTE_VIDEO = "<working folder of the film>"
#   powershell -ExecutionPolicy Bypass -File cvoice\night.ps1
#
# CELESTE_VOICE_PYTHON is the Python of the voice environment, CELESTE_FILM_PYTHON the one of the film.
# The models are already downloaded (HF_HUB_OFFLINE). ASCII only: Windows PowerShell 5.1.
if (-not $env:CELESTE_VIDEO) { $env:CELESTE_VIDEO = "$HOME\Desktop\Celeste-Video" }
$voice = if ($env:CELESTE_VOICE_PYTHON) { $env:CELESTE_VOICE_PYTHON } else { "$env:USERPROFILE\.venvs\celeste-voice\Scripts\python.exe" }
$film = if ($env:CELESTE_FILM_PYTHON) { $env:CELESTE_FILM_PYTHON } else { 'python' }
$env:HF_HUB_OFFLINE = '1'; $env:PYTHONUTF8 = '1'; $env:PYTHONUNBUFFERED = '1'; $env:TQDM_DISABLE = '1'
$work = "$env:CELESTE_VIDEO\work\voice"
New-Item -ItemType Directory -Force $work | Out-Null
Set-Location (Split-Path $PSScriptRoot)

function Write-Step($text) { "$(Get-Date -Format s) $text" | Tee-Object -FilePath "$work\night.log" -Append }
function Invoke-Voice($python, [string[]]$arguments) {
    $log = "$work\$($arguments[0])"
    $job = Start-Process -FilePath $python -ArgumentList (@('-m', 'cvoice') + $arguments) -NoNewWindow -PassThru -RedirectStandardOutput "$log.log" -RedirectStandardError "$log.err.log"
    $null = $job.Handle
    $job.WaitForExit()
    $script:code = $job.ExitCode
}

Write-Step 'speak: three takes of every line'
Invoke-Voice $voice @('speak')
if ($code -ne 0) { Write-Step "speak failed, code $code, see speak.err.log"; exit 1 }
foreach ($takes in 5, 8) {
    Write-Step 'judge'
    Invoke-Voice $voice @('judge')
    if ($code -eq 0) { break }
    $again = Select-String -Path "$work\judge.log" -Pattern '^AGAIN (.+)$' | Select-Object -Last 1
    if (-not $again) { Write-Step 'judge failed, see judge.err.log'; exit 1 }
    $lines = $again.Matches[0].Groups[1].Value -split ' '
    Write-Step "more takes ($takes) for lines $lines"
    Invoke-Voice $voice (@('speak') + $lines + @('--takes', "$takes"))
}
if ($code -ne 0) { Write-Step 'judge, last round'; Invoke-Voice $voice @('judge') }
$judged = $code
Write-Step 'assemble'
Invoke-Voice $film @('assemble')
Write-Step "done: judge $judged (1 = some line not word-perfect or weak, see judge.log), assemble $code (1 = some line runs over, see assemble.log)"
