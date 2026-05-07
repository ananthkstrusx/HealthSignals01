#!/bin/bash

echo "=== Release Health ==="

npm run build || exit 1

echo
echo "Largest Runtime Bundles"

find dist/assets -name "*.js" \
-exec du -h {} + \
| sort -hr \
| head -20
