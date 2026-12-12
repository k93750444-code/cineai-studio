param(
  [Parameter(Mandatory=$true)][string]$InputList,
  [Parameter(Mandatory=$true)][string]$OutputFile
)
# InputList must be an FFmpeg concat demuxer list containing only files
# the current user is authorized to use. Review paths before running.
if (!(Get-Command ffmpeg -ErrorAction SilentlyContinue)) {
  Write-Error "FFmpeg was not found. Install FFmpeg and add it to PATH."
  exit 1
}
ffmpeg -f concat -safe 0 -i $InputList -c:v libx264 -pix_fmt yuv420p -c:a aac -movflags +faststart $OutputFile
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
Write-Host "Export completed: $OutputFile"
