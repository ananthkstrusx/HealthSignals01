#!/bin/bash

echo "=== Build Health ==="

npm run build || exit 1

echo
echo "Largest Runtime Chunks"

find dist/assets -name "*.js" \
-exec du -h {} + \
| sort -hr \
| head -20
