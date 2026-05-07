#!/bin/bash

echo "=== Largest Bundles ==="

find dist/assets -name "*.js" \
-exec du -h {} + \
| sort -hr \
| head -20
