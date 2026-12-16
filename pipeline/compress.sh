#!/bin/sh
# Inputs are the three original, full-bleed atlas sheets.
set -eu
ffmpeg -loglevel error -y -i "$1" -c:v libwebp -quality 94 assets/fronts.webp
ffmpeg -loglevel error -y -i "$2" -c:v libwebp -quality 91 assets/windows.webp
ffmpeg -loglevel error -y -i "$3" -c:v libwebp -quality 91 assets/portico.webp
