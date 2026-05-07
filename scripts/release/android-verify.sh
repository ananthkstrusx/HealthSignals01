#!/bin/bash

if [ -f android/app/build/outputs/bundle/release/app-release.aab ]; then
  echo "✅ Android AAB exists"
else
  echo "❌ Android AAB missing"
  exit 1
fi
