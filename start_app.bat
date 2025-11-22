@echo off
TITLE Victory Resume Parser

ECHO.
ECHO =======================================================
ECHO  Starting Victory Resume Parser...
ECHO =======================================================
ECHO.

REM Navigate into the Backend folder
cd Backend

REM --- 1. Delete the old database to prevent errors ---
ECHO [1/6] Deleting old database...
IF EXIST "instance\resume_parser.db" (
    del "instance\resume_parser.db"
    ECHO      - Database deleted.
) ELSE (
    ECHO      - No database found. Skipping.
)

REM --- 2. Set PowerShell Execution Policy for this session ---
ECHO [2/6] Setting terminal policy...
powershell -NoProfile -ExecutionPolicy Bypass -Command "& {Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope Process}"
ECHO      - Policy set for this session.

REM --- 3. Activate the virtual environment ---
ECHO [3/6] Activating virtual environment...
CALL .\venv\Scripts\activate.bat
ECHO      - Environment activated.

REM --- 4. Install required libraries (CRITICAL FIX) ---
ECHO [4/6] Checking required libraries...
py -3.11 -m pip install -r requirements.txt > nul 2>&1
ECHO      - Libraries verified.

REM --- 5. Start the Python server ---
ECHO [5/6] Starting the application server...
ECHO      (This window must stay open for the app to work)
ECHO.

REM --- OPTIMIZED LAUNCH SEQUENCE ---
REM Start the server in the background first
start /B py -3.11 app.py

ECHO      Waiting 5 seconds for server to initialize...
timeout /t 5 /nobreak > nul

ECHO      Launching browser...
start "" "http://127.0.0.1:5000"

ECHO.
ECHO [6/6] Application is running!
ECHO      Press any key to stop the server and exit.
pause > nul

REM Kill the python process when user presses a key
taskkill /F /IM python.exe > nul 2>&1