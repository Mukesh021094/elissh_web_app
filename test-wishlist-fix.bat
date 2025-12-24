@echo off
echo 🔧 Testing Wishlist Fix...

echo 📦 Starting backend server...
start "Backend Server" cmd /k "cd backend && npm run dev"

echo ⏳ Waiting for backend to start...
timeout /t 5 /nobreak > nul

echo 🧪 Testing wishlist API endpoint...
curl -X GET http://localhost:5000/api/wishlist -H "Content-Type: application/json"

echo.
echo 🌐 Starting frontend...
start "Frontend Server" cmd /k "npm run dev"

echo.
echo ✅ Servers started! Test wishlist functionality at:
echo 📱 Frontend: http://localhost:5173
echo 🔧 Backend: http://localhost:5000/api
echo.
echo 🧪 To test wishlist:
echo 1. Login to the website
echo 2. Click heart icon on any product
echo 3. Check if wishlist count appears in header
echo 4. Visit /wishlist page to see items
echo.
pause