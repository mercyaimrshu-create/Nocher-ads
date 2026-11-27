#!/bin/zsh
# Clean voice recordings: high-pass 80 Hz, FFT noise reduction, light compression,
# two-pass loudnorm to -16 LUFS (TP -1.5). Originals are never touched; output = <name>_clean.<ext> next to it.
# Usage: clean_voice.sh <file> [more files...]     (any audio ffmpeg can read: m4a, mp3, wav, ...)
PRE="highpass=f=80,afftdn=nf=-25:tn=1,acompressor=threshold=-20dB:ratio=2.5:attack=10:release=150:makeup=1.5"

if (( $# == 0 )); then
  echo "Usage: $(basename "$0") <audio file> [more files...]"
  echo "Example: $(basename "$0") ~/Downloads/recording.m4a"
  exit 1
fi

fails=0
for IN in "$@"; do
  if [[ ! -f "$IN" ]]; then
    echo "✗ Not found: $IN" >&2; fails=$((fails + 1)); continue
  fi
  if [[ "$IN" == *_clean.* ]]; then
    echo "• Skipped (already cleaned): $IN" >&2; continue
  fi
  dir=$(dirname "$IN"); base=$(basename "$IN"); name="${base%.*}"; ext="${base##*.}"
  OUT="$dir/${name}_clean.$ext"

  # pass 1: measure loudness after the cleanup chain
  M=$(ffmpeg -hide_banner -nostats -i "$IN" -af "$PRE,loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json" -f null - 2>&1)
  J=$(echo "$M" | sed -n '/^{/,/^}/p')
  vals=$(echo "$J" | python3 -c 'import json,sys
try:
    d=json.load(sys.stdin); print(d["input_i"],d["input_tp"],d["input_lra"],d["input_thresh"],d["target_offset"])
except Exception: pass' 2>/dev/null)
  if [[ -z "$vals" ]]; then
    echo "✗ Could not read audio from: $IN" >&2
    echo "$M" | grep -iE "error|invalid|no such|does not contain" | head -3 | sed 's/^/    /' >&2
    fails=$((fails + 1)); continue
  fi
  read I TP LRA TH OFF <<< "$vals"
  if [[ "$I" == "-inf" ]]; then
    echo "✗ Silent file (nothing to normalize): $IN" >&2; fails=$((fails + 1)); continue
  fi

  # pass 2: apply with the measured values (one linear gain change)
  CODEC=(); [[ "$ext" == (m4a|M4A|aac) ]] && CODEC=(-c:a aac -b:a 192k)
  if ffmpeg -hide_banner -loglevel error -y -i "$IN" \
      -af "$PRE,loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=${I}:measured_TP=${TP}:measured_LRA=${LRA}:measured_thresh=${TH}:offset=${OFF}:linear=true,aresample=48000" \
      "${CODEC[@]}" "$OUT"; then
    echo "✓ $OUT  (was ${I} LUFS → -16 LUFS)"
  else
    echo "✗ ffmpeg failed writing: $OUT" >&2; fails=$((fails + 1))
  fi
done
exit $(( fails > 0 ? 1 : 0 ))
