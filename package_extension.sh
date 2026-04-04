#!/bin/bash

# AlphaWindow Extension Packaging Script
# -------------------------------------
# This script bundles the Chrome Extension for submission.

EXT_DIR="./alpha-window-extension"
OUTPUT_DIR="./extension_submission"
ZIP_NAME="alpha_window_scraper_v101.zip"

echo "--- AlphaWindow Packaging Protocol Initiated ---"

# Ensure output directory exists
mkdir -p "$OUTPUT_DIR"

# Remove old ZIP if exists
rm -f "$OUTPUT_DIR/$ZIP_NAME"

# Bundle manifest, icons, and content.js
echo "[ ] Compressing AlphaWindow source fragments..."
cd "$EXT_DIR" || exit
zip -r "../$OUTPUT_DIR/$ZIP_NAME" manifest.json content.js icons/*.png

echo "[+] Success: $OUTPUT_DIR/$ZIP_NAME is ready for deployment."
echo "--- Protocol Complete ---"
