@echo off
REM ====================================
REM SmartIKP Auto Update — Daily Scraper
REM ====================================
REM Jalankan otomatis via Windows Task Scheduler
REM Setup: taskschd.msc > Create Task > Action > Start Program
REM   Program: path\to\auto_update.bat
REM   Start in: path\to\scraper\
REM ====================================

cd /d "%~dp0"
echo [%date% %time%] Auto Update dimulai...

python auto_update.py

echo [%date% %time%] Selesai.
