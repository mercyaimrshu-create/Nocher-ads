---
name: nocher-ad-short
description: Make a ~30-35 s vertical (1440x2560) comedy ad for the Nocher booking app ("Очергүй захиалга", nocher.mn) in the low-poly 3D style - the user's own low-poly character (navy suit, curtain fringe) talks to the white Nocher app-icon cube in a "phone world", books something in three taps (card pops), then a hard cut to the real place where the plan goes funnily wrong, ending on a deadpan Nocher line and the logo end card. Mongolian dialogue voiced with ElevenLabs (Bilguun / Jessica / Sokoo), word-for-word subtitles, synthesized music + SFX, three.js inside Remotion. Use whenever the user asks for another Nocher / Noocher ad, "same video but different script", "like the barber / date / court / dentist / PC ad", a new booking-scenario short for Nocher (barber, restaurant, gym, karaoke, dentist, car wash...), or says "use the nocher skill" - even if they only give a one-line scenario.
---

# Nocher ad short

A two-scene comedy ad. Scene A is a stylised "phone world" (giant phone on a counter, salon bulbs, big blurred Nocher
screens): the guy asks Nocher for something, Nocher books it in three taps, a booking card pops. Hard cut to scene B,
the real place: the booking worked perfectly, the *rest* of the guy's plan did not. Nocher gets the last deadpan word,
then the end card. The reference cut is the barber ad (`references/barber_sheet.jpg`, 31.8 s).

Proven ads (same cast, same style): "3 цаг", dentist, anniversary, basketball court, date, PC VIP room, barber.

## Before you start: the house rules

These came from real corrections. Each one cost a re-render when it was missed.

- **Same guy every time.** The guy is `new Owner()` with default options: navy suit, curtain fringe, white Nocher
  wordmark on the jacket back, pill pin on the chest. Don't restyle him per ad; he is the user. Other people
  (barber, friend) are extra `Owner({...})` instances with different skin, hair, cloth and `branded: false`.
- **Same voices every time.** Guy = Bilguun `KQhNCZcXa4AKEt3GoAdo`, Nocher = Jessica `cgSgspJ2msm6clMCkdW9`, a third male
  = Sokoo `ZY2eShwTXxMs91i4OIqr`. Model `eleven_v4`. Only Bilguun and Sokoo are native Mongolian, and both are male.
  ElevenLabs has no Mongolian female voice.
- **Jessica cannot say "очер".** Every attempt came out as "очиргүй": "очэргүй", "Очэр-гүй", moving it mid-sentence,
  even splicing an old take. So the word "очер" / "очергүй" is spoken only by Bilguun or Sokoo. Write Nocher's lines
  around it ("Арван найман цагт сул."). The brand line "Очергүй захиалга" lives on the end card as text.
- **Spelling of the name.** In audio prompts write "Ноочер" (Bilguun says it right). In subtitles write **"Nocher"**
  (Latin, the brand), never "Ноочер". The ad opens with the guy saying "Хөөе Nocher!".
- **Mascot = the WHITE app icon** (white rounded cube, two black pill eyes). End card = `logo_white.png` wordmark +
  "Очергүй захиалга" + "nocher.mn". Add "Тун удахгүй" (white pill) when the user asks for the pre-launch version.
  Real brand files are in the user's `me/` folder; `logo_white.png` here is the cleaned copy (the original PNG has a
  7 % white haze).
- **Running gag:** Nocher's "Би апп." / "Би цаг захиалдаг. X биш." deadpan. Use one when it fits, not every time.
- **You can't hear audio.** Say so when you deliver. Subtitles follow the script; measure levels instead of guessing.

## The story formula

Write the script first and get it approved before building anything. The user iterates on the joke a lot, so show a
table (#, who, line, shot) and offer 2-3 endings.

1. **A1 hook (guy):** "Хөөе Nocher! ..." states the need + the stakes ("Нэг цагийн дараа болзоотой. Үсээ засуулах
   хэрэгтэй байна!").
2. **A2 Nocher:** finds it fast ("Ойрхон үсчин байна. Арван найман цагт сул.").
3. **A3 guy:** surprised by how easy it is. A guy line that says "очер" goes here ("Очер үнэхээр байхгүй юу?").
4. **A4 Nocher:** "Гурван товшилт..." + three tap clicks, the booking card pops (place, time, day, people, Баталгаажсан).
5. **A5 guy:** "Чи бол шилдэг нь!" (arm up).
6. **HARD CUT** to scene B with a big title of the booked day + time ("Баасан, 18:00"). No music change before the cut.
7. **B beats:** the real place; the guy's own plan backfires (the barber's first customer, nobody shows up to the court,
   the date doesn't come...). The joke must make sense on its own: the user rejects endings that need explaining.
   A 1.0 s silent beat before the punchline works well (stare / reveal).
8. **Guy's reaction:** short, often just "...Nocher..." (slow turn to the cube).
9. **Nocher's deadpan last line:** shifts the blame to the guy ("Чадвартай гэж хэлээгүй.").
10. Pull-back + end card (≈3 s).

Target ~30 s; real dialogue always lands at 31-35 s. Tell the user rather than cutting jokes.

## Files

Templates mirror the project layout (copy them into a Remotion 4 project's `src/videos/` and `noocher-ad/`):

| Template | Job |
|---|---|
| `templates/videos/nocher/cast.ts` | `Owner` (the guy; options standing/hoodie/shortHair/branded/skin/hair/cloth, `setRuined(on)` botched haircut) and `Mascot` (white cube; expressions calm/deadpan/guilty/happy). Shared by every ad: import as `../nocher/cast`. |
| `templates/videos/lensblur.ts` | thin-lens DOF pass. Goes to `src/videos/haircut/lensblur.ts` (the import path the ads use). |
| `templates/videos/nocher_barber/` | **Start here.** `Nocher.tsx` (World: scene A phone world + scene B barbershop, captions, title, end card, audio), `shots.ts` (cameras per shot name, segments from the timeline, mouth/blink), `ui.ts` (canvas textures: phone screen, booking card, big screens), `timeline.json` (generated). |
| `templates/videos/nocher_pc/`, `templates/videos/nocher/` | older variants (PC VIP room; the original single-scene "3 цаг" ad + `Turnaround.tsx` character sheet). |
| `templates/voice/barber/build_timeline.py` | the script as data: `(who, file, silent s, caption, pre-gap s, shot, guy expr, mascot expr)` per line → `timeline.json` (frames, mouth envelopes, card/taps/scene_b/chop/pull/card frames) + `public/nocher/<name>_voice.wav`. |
| `templates/audio/mix_barber.py` | soundtrack: lo-fi groove in scene A (ducked under voice), hard stop on the cut, scene-B ambience/SFX, sting, end-card chime → `public/nocher/<name>_mix_raw.wav`. |
| `templates/audio/sfx/` | CC0 SFX the mix uses (clicks, ding, wooshes; credits in `SFX_CREDITS_source.txt`). Copy to `noocher-ad/audio/src/`. |
| `templates/brand/` | `logo_white.png` → `public/nocher/`, `Montserrat.ttf` → `public/nocher/`. |
| `scripts/cut_take.py` | split one ElevenLabs take into per-line wavs + level-match. |
| `scripts/stills.sh`, `templates/bridge-stills.mjs` | QA stills (`bridge-stills.mjs` bundles once, much faster: `COMP=<Id> node scripts/bridge-stills.mjs <prefix> <f,f,f> 0.4`). |
| `scripts/render.sh` | final render with the flags that work. |

Requirements: Remotion 4 with `three`, `@remotion/three`, `@react-three/fiber`, `postprocessing`; Google Chrome;
ffmpeg; Python 3 with numpy (on the user's Mac: `/Library/Frameworks/Python.framework/Versions/3.14/bin/python3`,
plain `python3` has no numpy). The ElevenLabs MCP connector for voices.

## Pipeline

Set `NOCHER_ROOT` to the project root (the scripts default to the current directory). `<name>` = the new ad (e.g. `barber`).

1. **Script approved** (see formula). Write it into `noocher-ad/<name>/voice/build_timeline.py` (copy of the template).
   Rename `<name>` in the output paths at the bottom and in `mix_<name>.py`.
2. **Copy the scene code:** `cp -r src/videos/nocher_barber src/videos/nocher_<name>`, rename the export
   (`NocherBarber` → `Nocher<Name>`, `BARBER_FRAMES`), the audio file name and the title text, then register it in
   `src/Root.tsx` (1080x1920, 30 fps). Retext `ui.ts` (card: place, time, day, people).
3. **Placeholder voices first** (optional, free): edge-tts `mn-MN-BataaNeural` into `voice/placeholder/<stem>.wav`.
   `build_timeline.py` falls back to them, so you can build and check the picture before ElevenLabs answers.
4. **ElevenLabs voices**, one call per character, all of that character's lines in one prompt separated by
   `[long pause]`, with v4 tags (`[excited]`, `[deadpan]`, `[shocked, quietly]`...). One `creative_create_flow`
   first, pass its flow_id to every call. Download with `creative_get_flow_run_status` → `content_url` (curl).
   - "Free generations are busy" = nothing charged; don't retry in the same turn. Keep building with placeholders
     and ask the user to retry.
   - Default 2 takes; keep the tighter one and save the other next to it.
5. **Cut + level:** `python3 scripts/cut_take.py voice/guy.mp3 voice/g 5` (also `n`, `b`...). It fails loudly on a
   wrong line count or a silent clip. To replace one word or drop a lead word ("Тийм."), cut at a silence found by
   `silencedetect`, always with `-ss` before `-i`.
6. **Timeline:** `python3 build_timeline.py` prints total length, scene-B frame and line frames.
   `scene_b` must equal the first scene-B line's start − 3 frames (the shot start), or the new camera shows the old
   world for 3 frames.
7. **Scene B:** build the place in `World` (`this.court` group): lights, floor, set dressing, extra characters,
   per-frame gags in `update(f)`. Add its cameras to `CAMS` in `shots.ts`, named per shot in the script.
8. **QA stills** at one frame per line + the cut + the end card; tile with ffmpeg and look. Typical fixes: a camera
   behind someone's head (move yaw to the open side), a prop in the foreground, characters facing away
   (`root.rotation.y`), the guy's arms poking through a cape (`arm.sh.visible = false`).
9. **Mix:** `python3 noocher-ad/audio/mix_<name>.py`, then
   `ffmpeg -i public/nocher/<name>_mix_raw.wav -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 public/nocher/<name>_mix.wav`.
   Check per-line levels (all speech within ~1 dB) before rendering. Keep any constant room noise very low; hiss was
   the second thing the user heard as "bad audio".
10. **Render:** `scripts/render.sh Nocher<Name> out/nocher_<name>/nocher_<name>_final.mp4` (~5 min), contact sheet of
    the final, send the file. Say what you could not check (audio by ear).

## When the user says the audio sounds bad

Measure before re-generating anything (credits):
1. Peak/RMS of every line wav: a silent line means a bad cut (the `-ss` after `-i` + `afade` bug).
2. Per-line RMS in the voice track: Jessica is ~5 dB quieter than Bilguun until levelled.
3. Then ask which word sounds wrong. Pronunciation problems in Jessica's lines are fixed by rewriting the line
   (never by respelling), or by giving the word to a male voice.
