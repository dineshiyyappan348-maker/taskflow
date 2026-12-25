@echo off
cd /d "%~dp0"
if not exist "out\gym\Main.class" (
  echo The application has not been compiled yet. Run compile.bat first.
  pause
  exit /b 1
)
java -cp "out;lib\mysql-connector-j-26.10.0.jar" gym.Main
if errorlevel 1 pause
