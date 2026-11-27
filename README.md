# Nocher ads

Claude skill for making Nocher booking-app ad shorts: ~30-35 s vertical (1440x2560) low-poly 3D comedy videos.
The guy talks to the white Nocher cube in a "phone world", books in three taps, hard cut to the real place where
his plan goes wrong, deadpan Nocher line, logo end card. Mongolian dialogue voiced with ElevenLabs, rendered with
three.js inside Remotion.

## Install the skill

- **Claude app:** download `nocher-ad-short.skill` and open it (or drop it into a chat), then click **Save skill**.
- **Claude Code:** copy the folder into your skills directory:
  ```bash
  cp -R skills/nocher-ad-short ~/.claude/skills/
  ```

Then ask Claude for a new ad, for example: "Make a Nocher ad: karaoke room booking".

## What you need

- A Remotion 4 project with `three`, `@remotion/three`, `@react-three/fiber`, `postprocessing`
- Google Chrome, ffmpeg, Python 3 with numpy
- The ElevenLabs connector in Claude (voices use your own ElevenLabs credits)

## Contents

- `skills/nocher-ad-short/SKILL.md`: story formula, house rules, step-by-step pipeline
- `skills/nocher-ad-short/templates/`: scene code (barber ad = main template), character file, timeline and sound-mix scripts, SFX, logo, font
- `skills/nocher-ad-short/scripts/`: `cut_take.py` (split + level ElevenLabs takes), `render.sh`, `stills.sh`
- `skills/nocher-ad-short/references/barber_sheet.jpg`: frames from the finished barber ad

SFX credits: `skills/nocher-ad-short/templates/audio/SFX_CREDITS_source.txt`. Montserrat font: SIL Open Font License.
