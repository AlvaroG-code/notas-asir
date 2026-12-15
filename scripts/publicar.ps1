# Publica la app en Netlify (notas-asir-ags.netlify.app)
# Uso:  $env:NETLIFY_TOKEN = "nfp_..."   y luego   .\scripts\publicar.ps1

$site = '86d60eba-58d0-4f31-9b12-71ab481d13c4'
cmd /c "npm run build >nul 2>&1"; if ($LASTEXITCODE -ne 0) { throw 'Falló npm run build' }
$zip = Join-Path $env:TEMP 'notas-asir-dist.zip'
Remove-Item $zip -ErrorAction SilentlyContinue
Push-Location dist; & "$env:SystemRoot\System32\tar.exe" -a -c -f $zip *; Pop-Location
$d = Invoke-RestMethod -Method Post -Uri "https://api.netlify.com/api/v1/sites/$site/deploys" `
  -Headers @{ Authorization = "Bearer $env:NETLIFY_TOKEN" } -ContentType 'application/zip' -InFile $zip
"Publicado: https://notas-asir-ags.netlify.app (deploy $($d.id))"
