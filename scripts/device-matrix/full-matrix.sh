#!/bin/bash

DEVICES=(
  "Pixel_7"
)

for DEVICE in "${DEVICES[@]}"
do

  echo "========================================"
  echo "TESTING: $DEVICE"
  echo "========================================"

  adb emu kill || true

  sleep 5

  ~/Documents/HealthSignals/scripts/device-matrix/start-device.sh "$DEVICE"

  sleep 25

  ~/Documents/HealthSignals/scripts/device-matrix/deploy.sh

  sleep 20

  ~/Documents/HealthSignals/scripts/device-matrix/check-memory.sh \
  > ~/Documents/HealthSignals/reports/device-matrix/${DEVICE}-memory.txt

  ~/Documents/HealthSignals/scripts/device-matrix/check-rendering.sh \
  > ~/Documents/HealthSignals/reports/device-matrix/${DEVICE}-rendering.txt

  adb logcat -d \
  > ~/Documents/HealthSignals/reports/device-matrix/${DEVICE}-logcat.txt

done

echo "✅ Matrix testing complete"
