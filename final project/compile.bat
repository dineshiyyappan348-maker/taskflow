@echo off
cd /d "%~dp0"
if not exist "lib\mysql-connector-j-26.10.0.jar" (
  echo MySQL Connector/J was not found in the lib folder.
  pause
  exit /b 1
)
if not exist out mkdir out
if exist "out\gym" rmdir /s /q "out\gym"
javac -encoding UTF-8 -cp "lib\mysql-connector-j-26.10.0.jar" -d out src\gym\*.java
if errorlevel 1 (
  echo Compilation failed.
  pause
  exit /b 1
)
echo Compilation successful.
pause
