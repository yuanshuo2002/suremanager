@echo off
title SureManager
echo ═══════════════════════════════════════════════════════════
echo   SureManager - 项目管理与任务分配系统
echo ═══════════════════════════════════════════════════════════
echo.
echo 正在启动，请稍候...
echo.

cd /d "D:\DeepBlue\AIProjects\SureManager"

:: 使用 start 命令在新窗口启动，/min 最小化窗口
start "SureManager-Dev" /min cmd /c "npm run dev"

echo ═══════════════════════════════════════════════════════════
echo   启动成功！
echo.
echo   - 应用窗口将在几秒后自动打开
echo   - 此窗口可以安全关闭
echo   - 如需停止应用，请在任务管理器中结束 Electron 进程
echo ═══════════════════════════════════════════════════════════
echo.
echo 按任意键关闭此窗口...
pause > nul