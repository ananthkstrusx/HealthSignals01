#!/bin/bash

echo "=== Runtime Performance Check ==="

find dist/assets -name "*.js" \
-exec du -h {} + \
| sort -hr \
| head -20

echo
echo "=== Oversized Runtime Files ==="

find src \
\( -name "*.tsx" -o -name "*.ts" \) \
-exec wc -l {} + \
| awk '$1 > 700'
