@echo off
echo 🚀 Starting Elissh Cosmetics Local Development...

echo 📦 Installing dependencies...
call npm install
cd backend
call npm install
cd ..

echo 🌱 Setting up banners (if needed)...
if not exist "backend\uploads\banners\new_arrival_1.png" (
    echo Setting up banners for first time...
    call setup-local-banners.bat
) else (
    echo Banners already set up ✅
)

echo 🖥️ Starting development servers...
echo.
echo Frontend will start at: http://localhost:5173
echo Backend will start at: http://localhost:5000
echo Admin panel: http://localhost:5173/admin
echo.

start "Backend Server" cmd /k "cd backend && npm run dev"
timeout /t 3 /nobreak > nul
start "Frontend Server" cmd /k "npm run dev"

echo ✅ Development servers starting...
echo 📱 Open http://localhost:5173 in your browser
pause