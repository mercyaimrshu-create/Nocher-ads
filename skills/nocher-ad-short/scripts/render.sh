#!/usr/bin/env bash
# Final render of a Nocher ad at 1440x2560. usage: scripts/render.sh <CompositionId> <out.mp4>
# --gl=angle + real Chrome: the default headless shell software-renders WebGL and hangs on heavy frames.
# Scale must be exactly 1.3333333333333333 (1.3333 gives a non-integer height and fails).
set -euo pipefail
npx remotion render src/index.ts "$1" "$2" --gl=angle \
  --browser-executable="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
  --concurrency=4 --scale=1.3333333333333333
ffprobe -v error -show_entries stream=width,height:format=duration -of csv=p=0 "$2"
