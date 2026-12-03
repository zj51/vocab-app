# 一键重新构建并发布到 GitHub Pages
# 用法：在项目文件夹里执行 powershell -File deploy.ps1

$git = 'D:\Git\bin\git.exe'          # 本机 Git 路径（没在 PATH 里）
$proxy = 'http://127.0.0.1:7890'     # Clash 代理，直连 GitHub 会超时
$root = $PSScriptRoot
$ghpages = Join-Path $root '.ghpages'

Set-Location $root

Write-Host '[1/4] 构建中...' -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host '构建失败，已中止。' -ForegroundColor Red; exit 1 }

Write-Host '[2/4] 同步到 gh-pages 工作目录...' -ForegroundColor Cyan
Get-ChildItem -LiteralPath $ghpages -Force |
  Where-Object { $_.Name -ne '.git' } |
  Remove-Item -Recurse -Force
Copy-Item -LiteralPath (Join-Path $root 'dist\*') -Destination $ghpages -Recurse -Force
New-Item -ItemType File -Path (Join-Path $ghpages '.nojekyll') -Force | Out-Null

Write-Host '[3/4] 提交并推送 gh-pages...' -ForegroundColor Cyan
Set-Location $ghpages
& $git add -A
& $git commit -m ("Deploy: " + (Get-Date -Format 'yyyy-MM-dd HH:mm')) *> $null
& $git -c "http.proxy=$proxy" -c "https.proxy=$proxy" push origin gh-pages

Write-Host '[4/4] 提交并推送源码到 main...' -ForegroundColor Cyan
Set-Location $root
& $git add -A
& $git commit -m ("Update: " + (Get-Date -Format 'yyyy-MM-dd HH:mm')) *> $null
& $git -c "http.proxy=$proxy" -c "https.proxy=$proxy" push origin main

Write-Host '完成。GitHub Pages 大约 1 分钟后重新构建，网址：https://zj51.github.io/vocab-app/' -ForegroundColor Green
