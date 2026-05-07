#!/bin/bash

cd ~/Documents/HealthSignals || exit 1

npm run build || exit 1

npx cap sync android || exit 1

cd android || exit 1

./gradlew installDebug || exit 1

adb shell monkey -p com.forecurahealthsignals.myapp -c android.intent.category.LAUNCHER 1

sleep 10

echo "✅ App launched"
