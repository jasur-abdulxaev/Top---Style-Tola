@echo off
chcp 65001 >nul
title TOLA Textile - lokal server
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo [!] Node.js topilmadi. https://nodejs.org dan "LTS" versiyani o'rnating,
  echo     so'ng shu faylni qayta ishga tushiring.
  start "" https://nodejs.org/
  pause
  exit /b 1
)

if not exist node_modules (
  echo Kutubxonalar o'rnatilmoqda (faqat birinchi marta, 1-2 daqiqa^)...
  call npm install --no-audit --no-fund
  if errorlevel 1 (
    echo [!] npm install xato bilan tugadi.
    pause
    exit /b 1
  )
)

echo.
echo Sayt:        http://localhost:3000
echo Admin-panel: http://localhost:3000/admin   (parol: admin123)
echo To'xtatish uchun shu oynani yoping yoki Ctrl+C bosing.
echo.
start "" http://localhost:3000
node src/server.js
pause
