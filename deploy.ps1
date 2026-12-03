# 一键重新构建并发布到 GitHub Pages
# 用法：在项目文件夹里右键运行，或执行 powershell -File deploy.ps1

$ErrorActionPreference = 'Continue'
$git = 'D:\Git\bin\git.exe'          # 本机 Git 路径
$proxy = 'http://127.0.0.1:7890'     # Clash 代理，直连 GitHub 会超时

$root = $PSScriptRoot
Set-Location $root

Write-Host '[1/3] 构建中...' -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host '构建失败，已中止。' -ForegroundColor Red; exit 1 }

Write-Host '[2/3] 更新 gh-pages 分支...' -ForegroundColor Cyan
Copy-Item -LiteralPath "$root\dist\index.html" -Destination "$root\.ghpages\index.html" -Force
Set-Location "$root\.ghpages"
& $git add -A
& $git commit -m ("Deploy: " + (Get-Date -Format 'yyyy-MM-dd HH:mm'))
& $git -c "http.proxy=$proxy" -c "https.proxy=$proxy" push origin gh-pages

Write-Host '[3/3] 提交源码到 main...' -ForegroundColor Cyan
Set-Location $root
& $git add -A
& $git commit -m ("Update: " + (Get-Date -Format 'yyyy-MM-dd HH:mm'))
& $git -c "http.proxy=$proxy" -c "https.proxy=$proxy" push origin main

Write-Host '完成。稍等 1 分钟访问你的 GitHub Pages 网址即可。' -ForegroundColor Green
