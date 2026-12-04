@echo off
chcp 65001 >nul
title KORTA (By CJTP Systems) - Publicador Rapido a Produccion
cd /d "%~dp0"

echo ========================================================
echo   KORTA - By CJTP Systems ^| Actualizador en 1 Clic
echo ========================================================
echo.

set /p MSG="Describe brevemente el cambio (o presiona ENTER para automatico): "
if "%MSG%"=="" set MSG=Actualizacion del sistema KORTA

echo.
echo [1/3] Verificando que no existan errores (npm run build)...
call npm run build
if errorlevel 1 (
  echo.
  echo [ERROR] Se detecto un problema en la compilacion. No se subio nada para proteger produccion.
  pause
  exit /b 1
)

echo.
echo [2/3] Guardando cambios locales en Git...
git add .
git commit -m "%MSG%"

echo.
echo [3/3] Enviando actualizacion en vivo a Vercel (korta-five.vercel.app)...
git push origin main

echo.
echo ========================================================
echo   LISTO! En ~45 segundos Vercel actualizara tu sistema
echo   en vivo para todos tus barberos automaticamente.
echo ========================================================
pause
