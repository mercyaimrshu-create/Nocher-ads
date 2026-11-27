#!/usr/bin/env bash
# Render look-check stills and join them side by side.
# usage: scripts/stills.sh <CompositionId> <outdir> <frame,frame,...> [scale=0.5]
set -euo pipefail
COMP=$1; OUT=$2; FRAMES=$3; SCALE=${4:-0.5}
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
mkdir -p "$OUT"; ins=()
for f in ${FRAMES//,/ }; do
  npx remotion still src/index.ts "$COMP" "$OUT/s_$f.jpg" --frame="$f" --scale="$SCALE" --gl=angle --browser-executable="$CHROME" >/dev/null
  ins+=(-i "$OUT/s_$f.jpg")
done
n=$(( ${#ins[@]} / 2 ))
if [ "$n" -gt 1 ]; then ffmpeg -loglevel error -y "${ins[@]}" -filter_complex "hstack=$n" "$OUT/sheet.jpg"; else cp "$OUT/s_$FRAMES.jpg" "$OUT/sheet.jpg"; fi
echo "$OUT/sheet.jpg"
