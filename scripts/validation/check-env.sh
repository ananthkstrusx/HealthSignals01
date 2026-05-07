#!/bin/bash

echo "=== Environment Validation ==="

REQUIRED=(
  "VITE_SUPABASE_URL"
  "VITE_SUPABASE_ANON_KEY"
)

MISSING=0

for VAR in "${REQUIRED[@]}"; do
  if ! grep -q "$VAR" .env.production 2>/dev/null; then
    echo "❌ Missing $VAR"
    MISSING=1
  else
    echo "✅ Found $VAR"
  fi
done

exit $MISSING
