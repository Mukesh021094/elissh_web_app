@echo off
echo 🚀 Starting Frontend Deployment...

REM Clear previous build
echo 🧹 Cleaning previous build...
if exist dist rmdir /s /q dist
if exist node_modules\.vite rmdir /s /q node_modules\.vite

REM Build the frontend
echo 🔨 Building frontend...
call npm run build

REM Check if build was successful
if exist dist (
    echo ✅ Build successful!
    echo 📋 Ready for deployment
    echo 📍 Build files are in: dist/
) else (
    echo ❌ Build failed! Check the errors above.
    pause
    exit /b 1
)

pause