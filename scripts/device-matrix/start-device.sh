#!/bin/bash

DEVICE=$1

if [ -z "$DEVICE" ]; then
  echo "Usage: start-device.sh <AVD_NAME>"
  exit 1
fi

~/Library/Android/sdk/emulator/emulator -avd "$DEVICE" &

adb wait-for-device

echo "✅ $DEVICE booted"
