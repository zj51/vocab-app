# 一键重新构建并发布到 GitHub Pages
# 用法：在项目文件夹里执行 powershell -File deploy.ps1

$git = 'D:\Git\bin\git.exe'          # 本机 Git 路径（没在 PATH 里）
$root = $PSScriptRoot
$ghpages = Join-Path $root '.ghpages'

# 自动判断 Clash 代理是否在运行：开着就走代理，没开就直连，避免推送失败
$proxyOn = $false
try {
  $proxyOn = (New-Object System.Net.Sockets.TcpClient).ConnectAsync('127.0.0.1', 7890).Wait(400)
} catch {
  $proxyOn = $false
}
if ($proxyOn) {
  $net = @('-c', 'http.proxy=http://127.0.0.1:7890', '-c', 'https.proxy=http://127.0.0.1:7890')
  Write-Host '检测到 7890 代理，推送走代理。' -ForegroundColor DarkGray
} else {
  $net = @('-c', 'http.proxy=', '-c', 'https.proxy=')
  Write-Host '未检测到代理，推送走直连。' -ForegroundColor DarkGray
}

Set-Location $root

Write-Host '[1/4] 构建中...' -ForegroundColor Cyan
npm run build
if ($LASTEXITCODE -ne 0) { Write-Host '构建失败，已中止。' -ForegroundColor Red; exit 1 }

Write-Host '[2/4] 同步到 gh-pages 工作目录...' -ForegroundColor Cyan
Get-ChildItem -LiteralPath $ghpages -Force |
  Where-Object { $_.Name -ne '.git' } |
  Remove-Item -Recurse -Force
Copy-Item -Path (Join-Path $root 'dist\*') -Destination $ghpages -Recurse -Force
New-Item -ItemType File -Path (Join-Path $ghpages '.nojekyll') -Force | Out-Null

Write-Host '[3/4] 提交并推送 gh-pages...' -ForegroundColor Cyan
Set-Location $ghpages
& $git add -A
& $git commit -m ("Deploy: " + (Get-Date -Format 'yyyy-MM-dd HH:mm')) *> $null
& $git @net push origin gh-pages

Write-Host '[4/4] 提交并推送源码到 main...' -ForegroundColor Cyan
Set-Location $root
& $git add -A
& $git commit -m ("Update: " + (Get-Date -Format 'yyyy-MM-dd HH:mm')) *> $null
& $git @net push origin main

Write-Host '完成。GitHub Pages 大约 1 分钟后重新构建，网址：https://zj51.github.io/vocab-app/' -ForegroundColor Green
