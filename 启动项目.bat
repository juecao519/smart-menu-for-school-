@echo off
chcp 65001 >nul
echo ========================================
echo   校园智慧餐饮系统 - 快速启动脚本
echo ========================================
echo.

:: 检查 Node.js 是否安装
where node >nul 2>&1
if %errorlevel% neq 0 (
    echo [错误] 未检测到 Node.js，请先安装 Node.js 20+
    echo 下载地址: https://nodejs.org/
    pause
    exit /b 1
)

echo [1/4] 检查 Node.js 版本...
node --version
echo.

echo [2/4] 安装后端依赖...
cd backend
if not exist node_modules (
    echo 正在安装后端依赖，请稍候...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 后端依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo 后端依赖已存在，跳过安装
)
echo.

echo [3/4] 初始化数据库...
call npm run test
if %errorlevel% neq 0 (
    echo [错误] 数据库初始化失败
    pause
    exit /b 1
)
echo.

echo [4/4] 安装前端依赖...
cd ../frontend
if not exist node_modules (
    echo 正在安装前端依赖，请稍候...
    call npm install
    if %errorlevel% neq 0 (
        echo [错误] 前端依赖安装失败
        pause
        exit /b 1
    )
) else (
    echo 前端依赖已存在，跳过安装
)
echo.

echo ========================================
echo   安装完成！
echo ========================================
echo.
echo 请按照以下步骤启动服务：
echo.
echo 1. 打开第一个终端窗口，运行：
echo    cd backend
echo    npm run dev
echo.
echo 2. 打开第二个终端窗口，运行：
echo    cd frontend
echo    npm run dev
echo.
echo 3. 浏览器访问: http://localhost:5173
echo.
echo 默认测试账号：
echo   学生: 2023010001 / password123
echo   管理员: 9999999999 / password123
echo.
pause
