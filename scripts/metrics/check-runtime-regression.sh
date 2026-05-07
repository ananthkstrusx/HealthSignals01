#!/bin/bash

echo "=== Runtime Regression Check ==="

find dist/assets -name "*.js" \
-exec du -h {} + \
| sort -hr \
| head -20
