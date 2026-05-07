#!/bin/bash

COUNT=$(grep -R "console\." src | wc -l)

LIMIT=150

echo "Console statements: $COUNT"

if [ "$COUNT" -gt "$LIMIT" ]; then
  echo "❌ Console debt exceeded"
  exit 1
fi

echo "✅ Console debt acceptable"
