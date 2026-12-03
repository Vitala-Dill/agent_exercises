@echo off
chcp 936 >nul 2>nul
setlocal EnableDelayedExpansion
cd /d "%~dp0"

echo ================================================
echo   辰光 Agent 平台 - 前端 Mock 一键启动
echo   模式: Mock（无需后端 / 数据库）
echo ================================================
echo.

REM ==================== 1. Node.js 环境 ====================
echo [1/3] 检查 Node.js 环境 ...
where node >nul 2>&1
if errorlevel 1 (
    echo.
    echo [错误] 未检测到 Node.js。请安装 Node.js 18 及以上版本后重试。
    echo.
    pause
    exit /b 1
)
for /f "delims=" %%v in ('node -v') do echo       Node.js %%v
echo.

REM ==================== 2. 前端依赖 ====================
echo [2/3] 检查前端依赖 ...
if not exist "node_modules" (
    echo       首次运行，正在安装 npm 依赖，请耐心等待 ...
    call npm.cmd install
    if errorlevel 1 (
        echo.
        echo [错误] npm 依赖安装失败，请检查网络后重试。
        pause
        exit /b 1
    )
) else (
    echo       依赖已就绪
)
echo.

REM ==================== 3. 启动 Mock 前端 ====================
echo [3/3] 启动前端 Mock 服务 ...
netstat -ano | findstr /c:":5173" | findstr /c:"LISTENING" >nul
if not errorlevel 1 (
    echo.
    echo [错误] 端口 5173 已被占用，请先关闭占用该端口的程序后重试。
    echo.
    pause
    exit /b 1
)

REM 强制 Mock 模式，避免受 .env.local 中 VITE_USE_MOCK=false 影响
set "VITE_USE_MOCK=true"

echo       访问地址: http://localhost:5173
echo       演示账号: admin / 123456
echo       按 Ctrl+C 可停止服务
echo.

start "" cmd /c "timeout /t 4 /nobreak >nul & explorer http://localhost:5173"
call npm.cmd run dev:mock

echo.
echo 前端服务已停止。
pause
