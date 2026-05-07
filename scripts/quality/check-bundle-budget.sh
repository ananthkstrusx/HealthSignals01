#!/bin/bash

LIMIT_MB=12

SIZE=$(du -sm dist | cut -f1)

if [ "$SIZE" -gt "$LIMIT_MB" ]; then
  echo "❌ Bundle budget exceeded: ${SIZE}MB"
  exit 1
fi

echo "✅ Bundle budget OK: ${SIZE}MB"
