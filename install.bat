@echo off
echo ============================================
echo   NETSENTRY - Installing Dependencies
echo ============================================

REM ---- Node dependencies ----
echo Deleting old node_modules and lock file...
IF EXIST node_modules (
    rmdir /s /q node_modules
)
IF EXIST package-lock.json (
    del /q package-lock.json
)

echo Installing core npm packages...
npm install

echo Installing required dependencies...
npm install express cors body-parser express-session bcryptjs better-sqlite3

echo.
echo ============================================
echo   Checking / Installing Nmap (Windows)
echo ============================================

REM ---- Check if nmap is already installed ----
where nmap >nul 2>nul
IF %ERRORLEVEL% EQU 0 (
    echo Nmap is already installed on this system.
) ELSE (
    echo Nmap not found. Trying to install with winget or Chocolatey...

    REM Try winget first
    where winget >nul 2>nul
    IF %ERRORLEVEL% EQU 0 (
        echo Installing Nmap using winget...
        winget install -e --id Nmap.Nmap
    ) ELSE (
        REM Try Chocolatey if available
        where choco >nul 2>nul
        IF %ERRORLEVEL% EQU 0 (
            echo Installing Nmap using Chocolatey...
            choco install nmap -y
        ) ELSE (
            echo.
            echo [!] Could not find winget or choco.
            echo     Please install Nmap manually from https://nmap.org/download.html
        )
    )
)

echo.
echo Installation complete!
pause
