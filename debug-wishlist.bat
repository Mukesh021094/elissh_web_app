@echo off
echo 🔍 Debugging Wishlist Issues...

echo 📊 Testing database operations...
cd backend
node test-wishlist-db.js

echo.
echo 🌐 Testing API endpoints...
echo Testing wishlist GET endpoint:
curl -X GET http://localhost:5000/api/wishlist -H "Content-Type: application/json"

echo.
echo Testing wishlist POST endpoint:
curl -X POST http://localhost:5000/api/wishlist/add/1 -H "Content-Type: application/json"

echo.
echo 📋 Check browser console for errors when testing wishlist
echo 🔧 Make sure backend server is running on port 5000
pause