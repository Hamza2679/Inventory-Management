#!/bin/bash

echo "Starting Flutter Inventory Management System..."
echo

echo "Checking Flutter installation..."
flutter --version
echo

echo "Installing dependencies..."
flutter pub get
echo

echo "Starting the application..."
echo "Choose your platform:"
echo "1. Web (Chrome)"
echo "2. Android"
echo "3. iOS (if on macOS)"
echo

read -p "Enter your choice (1-3): " choice

case $choice in
    1)
        echo "Starting web application..."
        flutter run -d chrome
        ;;
    2)
        echo "Starting Android application..."
        flutter run
        ;;
    3)
        echo "Starting iOS application..."
        flutter run -d ios
        ;;
    *)
        echo "Invalid choice. Starting web application by default..."
        flutter run -d chrome
        ;;
esac
