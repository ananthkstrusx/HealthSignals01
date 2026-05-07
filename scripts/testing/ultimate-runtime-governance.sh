#!/bin/bash

cd ~/Documents/HealthSignals || exit 1

echo "=================================================="
echo "HEALTHSIGNALS ULTIMATE RUNTIME GOVERNANCE"
echo "=================================================="

echo
echo "STEP 1 — CLEAN"
echo "=================================================="

rm -rf dist
rm -rf playwright-report
rm -rf test-results

echo
echo "STEP 2 — BUILD"
echo "=================================================="

npm run build || exit 1

echo
echo "STEP 3 — START DEV SERVER"
echo "=================================================="

npm run dev > /tmp/healthsignals-runtime.log 2>&1 &

DEV_PID=$!

echo "DEV SERVER PID: $DEV_PID"

sleep 15

echo
echo "STEP 4 — RUN PLAYWRIGHT SUITE"
echo "=================================================="

npx playwright test --workers=1

TEST_EXIT=$?

echo
echo "STEP 5 — FAILURE SUMMARY"
echo "=================================================="

find test-results -name "*.png" | head || true

find test-results -name "*.webm" | head || true

find test-results -name "*.zip" | head || true

echo
echo "STEP 6 — STOP SERVER"
echo "=================================================="

kill $DEV_PID || true

echo
echo "=================================================="
echo "RUNTIME GOVERNANCE COMPLETE"
echo "=================================================="

exit $TEST_EXIT
