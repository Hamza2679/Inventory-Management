@echo off
echo Starting Flutter Inventory Management System...
echo.

echo Checking Flutter installation...
flutter --version
echo.

echo Installing dependencies...
flutter pub get
echo.

echo Starting the application...
echo Choose your platform:
echo 1. Web (Chrome)
echo 2. Android
echo 3. iOS (if on macOS)
echo.

set /p choice="Enter your choice (1-3): "

if "%choice%"=="1" (
    echo Starting web application...
    flutter run -d chrome
) else if "%choice%"=="2" (
    echo Starting Android application...
    flutter run
) else if "%choice%"=="3" (
    echo Starting iOS application...
    flutter run -d ios
) else (
    echo Invalid choice. Starting web application by default...
    flutter run -d chrome
)

pause
