#!/bin/bash

find src \
\( -name "*.tsx" -o -name "*.ts" \) \
-exec wc -l {} + \
| awk '$1 > 900'
