@echo off
echo Starting build...
bun run build

if %ERRORLEVEL% NEQ 0 (
    echo Build failed!
    pause
    exit /b 1
)

echo Build completed successfully!
echo Starting Python server on port 8000...

cd public
python -m http.server 8000

pause