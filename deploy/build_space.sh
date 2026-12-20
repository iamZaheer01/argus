#!/usr/bin/env sh
# Assemble a self-contained folder for a Hugging Face Docker Space.
set -e
cd "$(dirname "$0")/.."
rm -rf build/space && mkdir -p build/space
cp -r vigil api artifacts requirements.txt Dockerfile build/space/
cp deploy/space/README.md build/space/README.md
find build/space -name __pycache__ -prune -exec rm -rf {} +
echo "build/space ready"
