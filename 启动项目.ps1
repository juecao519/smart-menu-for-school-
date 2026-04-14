# 校园智慧餐饮系统 - PowerShell 启动脚本
# 编码: UTF-8

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  校园智慧餐饮系统 - 快速启动脚本" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# 检查 Node.js 是否安装
try {
    $nodeVersion = node --version
    Write-Host "[1/4] 检查 Node.js 版本: $nodeVersion" -ForegroundColor Green
} catch {
    Write-Host "[错误] 未检测到 Node.js，请先安装 Node.js 20+" -ForegroundColor Red
    Write-Host "下载地址: https://nodejs.org/" -ForegroundColor Yellow
    Read-Host "按 Enter 键退出"
    exit 1
}

Write-Host ""

# 安装后端依赖
Write-Host "[2/4] 检查后端依赖..." -ForegroundColor Yellow
Set-Location backend
if (-not (Test-Path "node_modules")) {
    Write-Host "正在安装后端依赖，请稍候..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[错误] 后端依赖安装失败" -ForegroundColor Red
        Read-Host "按 Enter 键退出"
        exit 1
    }
} else {
    Write-Host "后端依赖已存在，跳过安装" -ForegroundColor Green
}
Write-Host ""

# 初始化数据库
Write-Host "[3/4] 初始化数据库..." -ForegroundColor Yellow
npm run test
if ($LASTEXITCODE -ne 0) {
    Write-Host "[错误] 数据库初始化失败" -ForegroundColor Red
    Read-Host "按 Enter 键退出"
    exit 1
}
Write-Host ""

# 安装前端依赖
Write-Host "[4/4] 检查前端依赖..." -ForegroundColor Yellow
Set-Location ../frontend
if (-not (Test-Path "node_modules")) {
    Write-Host "正在安装前端依赖，请稍候..." -ForegroundColor Yellow
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Host "[错误] 前端依赖安装失败" -ForegroundColor Red
        Read-Host "按 Enter 键退出"
        exit 1
    }
} else {
    Write-Host "前端依赖已存在，跳过安装" -ForegroundColor Green
}
Write-Host ""

# 返回项目根目录
Set-Location ..

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  安装完成！" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""
Write-Host "请按照以下步骤启动服务：" -ForegroundColor Yellow
Write-Host ""
Write-Host "1. 打开第一个 PowerShell 窗口，运行：" -ForegroundColor White
Write-Host "   cd backend" -ForegroundColor Gray
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "2. 打开第二个 PowerShell 窗口，运行：" -ForegroundColor White
Write-Host "   cd frontend" -ForegroundColor Gray
Write-Host "   npm run dev" -ForegroundColor Gray
Write-Host ""
Write-Host "3. 浏览器访问: http://localhost:5173" -ForegroundColor Cyan
Write-Host ""
Write-Host "默认测试账号：" -ForegroundColor Yellow
Write-Host "  学生: 2023010001 / password123" -ForegroundColor White
Write-Host "  管理员: 9999999999 / password123" -ForegroundColor White
Write-Host ""
Read-Host "按 Enter 键退出"
