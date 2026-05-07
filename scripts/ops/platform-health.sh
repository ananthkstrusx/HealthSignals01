#!/bin/bash

echo "=== Platform Health ==="

echo
echo "Largest Runtime Chunks"

find dist/assets -name "*.js" \
-exec du -h {} + \
| sort -hr \
| head -20

echo
echo "Oversized Source Files"

find src \
\( -name "*.tsx" -o -name "*.ts" \) \
-exec wc -l {} + \
| awk '$1 > 800'
