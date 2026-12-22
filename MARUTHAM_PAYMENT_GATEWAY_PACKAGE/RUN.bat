@echo off
setlocal EnableExtensions
title MARUTHAM - Standalone Registration Launcher

cd /d "%~dp0"

echo ============================================================================
echo   MARUTHAM - Vibrance 27 (Standalone Registration ^& Payment Package)
echo   Shree Venkateshwara Arts and Science (Co-Education) College, Gobi
echo ============================================================================
echo.

REM 1. Check Node.js runtime
where node >nul 2>&1
if errorlevel 1 (
    echo [ERROR] Node.js is not installed or not in PATH.
    echo Please install Node.js LTS ^(v18+ or v20+^) from https://nodejs.org/
    echo and then double-click RUN.bat again.
    echo.
    pause
    exit /b 1
)

REM 2. Check npm runtime
where npm >nul 2>&1
if errorlevel 1 (
    echo [ERROR] npm is not available in PATH.
    echo Please reinstall Node.js LTS from https://nodejs.org/ and try again.
    echo.
    pause
    exit /b 1
)

for /f "delims=" %%v in ('node -v') do set "NODE_VER=%%v"
for /f "delims=" %%v in ('npm -v') do set "NPM_VER=%%v"
echo [OK] Node.js %NODE_VER% and npm %NPM_VER% detected.
echo.

REM 3. Ensure .env files exist from safe templates (never overwrites existing .env)
if not exist "backend\.env" (
    if exist "backend\.env.example" (
        copy /y "backend\.env.example" "backend\.env" >nul
        echo [INFO] Created backend\.env from backend\.env.example ^(pending bank credentials^).
    )
)
if not exist "frontend\.env" (
    if exist "frontend\.env.example" (
        copy /y "frontend\.env.example" "frontend\.env" >nul
        echo [INFO] Created frontend\.env from frontend\.env.example.
    )
)

REM 4. Install backend dependencies if missing
if not exist "backend\node_modules" (
    echo [INFO] Installing backend dependencies ^(first run only^)...
    pushd "%~dp0backend"
    call npm install
    if errorlevel 1 (
        popd
        echo.
        echo [ERROR] Backend dependency installation failed.
        echo Check your internet connection or npm proxy settings and try again.
        pause
        exit /b 1
    )
    popd
    echo [OK] Backend dependencies installed.
    echo.
)

REM 5. Install frontend dependencies if missing
if not exist "frontend\node_modules" (
    echo [INFO] Installing frontend dependencies ^(first run only^)...
    pushd "%~dp0frontend"
    call npm install
    if errorlevel 1 (
        popd
        echo.
        echo [ERROR] Frontend dependency installation failed.
        echo Check your internet connection or npm proxy settings and try again.
        pause
        exit /b 1
    )
    popd
    echo [OK] Frontend dependencies installed.
    echo.
)

REM 6. Start Backend API server (Port 5050) in a separate window
echo [INFO] Starting Backend API server on http://localhost:5050 ...
cd /d "%~dp0backend"
start "MARUTHAM Backend (Port 5050)" cmd /k "node server.js"

REM 7. Start Frontend Vite server (Port 5175) in a separate window
echo [INFO] Starting Frontend Registration Form on http://localhost:5175 ...
cd /d "%~dp0frontend"
start "MARUTHAM Frontend (Port 5175)" cmd /k "npm run dev"

cd /d "%~dp0"

REM 8. Wait for servers to initialize and perform quick health check
echo [INFO] Waiting for servers to initialize...
timeout /t 5 /nobreak >nul

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:5050/health' -TimeoutSec 4; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if errorlevel 1 (
    echo [WARN] Backend health check did not respond yet on http://localhost:5050/health
    echo        Please check the "MARUTHAM Backend (Port 5050)" console window for any error
    echo        ^(for example, if port 5050 is already in use^).
) else (
    echo [OK] Backend API is healthy at http://localhost:5050/health
)

powershell -NoProfile -Command "try { $r = Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:5175' -TimeoutSec 4; if ($r.StatusCode -eq 200) { exit 0 } else { exit 1 } } catch { exit 1 }" >nul 2>&1
if errorlevel 1 (
    echo [WARN] Frontend server did not respond yet on http://localhost:5175
    echo        It may still be compiling; check the "MARUTHAM Frontend (Port 5175)" window.
) else (
    echo [OK] Frontend is running at http://localhost:5175
)

echo.
echo [INFO] Opening registration form in your default browser...
start "" "http://localhost:5175"

echo.
echo ============================================================================
echo   Servers launched in separate windows:
echo     Registration Form : http://localhost:5175
echo     Admin Preview     : http://localhost:5175/#admin ^(requires ADMIN_API_KEY^)
echo     Backend Health    : http://localhost:5050/health
echo.
echo   Payment Mode: pending_credentials ^(no real or fake charges are made^).
echo   To stop servers, close both "MARUTHAM Backend" and "MARUTHAM Frontend" windows.
echo ============================================================================
echo.
pause
exit /b 0
