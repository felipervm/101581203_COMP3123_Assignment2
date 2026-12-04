$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.IO.Compression.FileSystem
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$output = Join-Path $root 'submission'
New-Item -ItemType Directory -Force -Path $output | Out-Null
foreach ($project in @('backend','frontend')) {
    $source = Join-Path $root $project
    $stage = Join-Path $env:TEMP ('COMP3123_A2_FINAL_' + $project)
    $zip = Join-Path $output ('101581203_COMP3123_Assignment2_' + $project + '.zip')
    if (Test-Path $stage) { Remove-Item -LiteralPath $stage -Force -Recurse }
    New-Item -ItemType Directory -Force -Path $stage | Out-Null
    $files = Get-ChildItem -LiteralPath $source -Recurse -File -Force |
      Where-Object {
        $_.FullName -notmatch '[\\/](node_modules|\.git|dist|coverage|uploads)[\\/]' -and
        $_.Name -ne '.env' -and $_.Extension -ne '.zip' -and
        $_.FullName -notmatch '[\\/]logs[\\/].*\.log$'
      }
    foreach ($file in $files) {
        $relative = $file.FullName.Substring($source.Length).TrimStart('\','/')
        $target = Join-Path $stage $relative
        New-Item -ItemType Directory -Force -Path (Split-Path $target) | Out-Null
        Copy-Item -LiteralPath $file.FullName -Destination $target
    }
    if (Test-Path $zip) { Remove-Item -LiteralPath $zip -Force }
    Compress-Archive -Path "$stage\*" -DestinationPath $zip -Force
    Remove-Item -LiteralPath $stage -Recurse -Force
    $archive = [System.IO.Compression.ZipFile]::OpenRead($zip)
    try {
        $entries = @($archive.Entries)
        $names = @($entries | ForEach-Object { $_.FullName.Replace('\','/') })
        if (-not ($names -contains 'package.json')) { throw "$project.zip does not contain package.json" }
        if ($names -match '(^|/)node_modules/' -or $names -contains '.env') {
            throw "$project.zip accidentally includes node_modules or .env"
        }
        Write-Host ("PASS {0}: {1} files, {2} bytes" -f $project, $entries.Count, (Get-Item $zip).Length) -ForegroundColor Green
    } finally { $archive.Dispose() }
}
foreach ($file in @('docker-compose.yml','README.md','.env.example')) {
    Copy-Item -LiteralPath (Join-Path $root $file) -Destination (Join-Path $output $file) -Force
}
Copy-Item -LiteralPath (Join-Path $root 'backend\postman\COMP3123_Assignment2.postman_collection.json') -Destination (Join-Path $output 'COMP3123_Assignment2.postman_collection.json') -Force
Write-Host "Submission artifacts ready in: $output" -ForegroundColor Cyan
Get-ChildItem -LiteralPath $output | Select-Object Name, Length
