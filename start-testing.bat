@echo off
echo 🔔 SmartAgri Notification System Testing
echo ==========================================
echo.

echo 📋 Checking if you're in the correct directory...
if not exist "package.json" (
    echo ❌ Error: package.json not found
    echo Please navigate to your SmartAgri-Backend directory first
    echo cd "d:\SLIIT\2Y 2sem\project\ITP\SmartAgri-Backend"
    pause
    exit /b 1
)

echo ✅ Found package.json - in correct directory
echo.

echo 🚀 Starting Backend Server...
echo.
echo Opening new terminal for server...
start cmd /k "npm run dev"

echo.
echo ⏳ Waiting 5 seconds for server to start...
timeout /t 5 /nobreak > nul

echo.
echo 🌐 Testing server connection...
curl -s http://localhost:3000/api/notifications > nul
if %errorlevel% == 0 (
    echo ✅ Server is running and accessible
) else (
    echo ⚠️ Server might still be starting up
)

echo.
echo 📋 Next Steps:
echo.
echo 1. Open Postman
echo 2. Import these files:
echo    - postman-collection-notifications.json
echo    - postman-environment-notifications.json
echo 3. Select "SmartAgri Notification Environment"
echo 4. Follow the testing guide: HOW_TO_CHECK_NOTIFICATIONS.md
echo.
echo 🔍 Quick API Test URLs:
echo - Server Status: http://localhost:3000
echo - Notifications: http://localhost:3000/api/notifications
echo - Health Check: http://localhost:3000/api/users
echo.
echo 📚 Available Documentation:
echo - HOW_TO_CHECK_NOTIFICATIONS.md    (Step-by-step guide)
echo - NOTIFICATION_TESTING_GUIDE.md    (Comprehensive testing)
echo - ROUTER_IMPLEMENTATION_STATUS.md  (Technical details)
echo.
echo Happy Testing! 🎉
pause