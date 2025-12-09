@echo off
setlocal

echo Checking if this directory is a Git repository...
if not exist .git (
    echo This directory is not a Git repository. Initializing Git repository...
    git init
    if errorlevel 1 (
        echo Failed to initialize Git repository
        pause
        exit /b 1
    )
    echo Git repository initialized.
)

echo.
echo Adding all files to Git...
git add .
if errorlevel 1 (
    echo Failed to add files to Git
    pause
    exit /b 1
)

echo.
echo Checking for commit message parameter...
set COMMIT_MSG=%1
if "%COMMIT_MSG%"=="" set COMMIT_MSG=Update project files

echo Committing changes with message: "%COMMIT_MSG%"
git commit -m "%COMMIT_MSG%"
if errorlevel 1 (
    echo No changes to commit or failed to commit
    pause
    exit /b 1
)

echo.
echo Checking remote origin...
for /f %%i in ('git remote') do (
    if "%%i"=="origin" goto HAS_ORIGIN
)

:SET_REMOTE
echo Remote origin not found. Please enter your GitHub repository URL:
set /p REPO_URL="Enter GitHub repository URL (HTTPS or SSH): "
if "%REPO_URL%"=="" (
    echo No repository URL entered. Exiting.
    pause
    exit /b 1
)

echo Setting remote origin to %REPO_URL%
git remote add origin %REPO_URL%
if errorlevel 1 (
    echo Failed to set remote origin
    pause
    exit /b 1
)

:HAS_ORIGIN
echo.
echo Pushing to GitHub...
git push -u origin main
if errorlevel 1 (
    echo Failed to push to GitHub. Trying with master branch...
    git push -u origin master
    if errorlevel 1 (
        echo Failed to push to GitHub. Check your repository and connection.
        pause
        exit /b 1
    )
)

echo.
echo Successfully uploaded to GitHub!
echo Repository: %REPO_URL%
echo Commit message: "%COMMIT_MSG%"
pause