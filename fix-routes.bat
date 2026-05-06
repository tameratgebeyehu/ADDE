@echo off
echo Fixing duplicate Expo Router route conflicts...
del /f "apps\mobile\app\become-seller.tsx"
echo Deleted become-seller.tsx
del /f "apps\mobile\app\notifications.tsx"
echo Deleted notifications.tsx
echo All conflicts resolved! Now run: npm run dev:mobile -- --clear
pause
