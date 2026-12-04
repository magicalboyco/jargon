# Marble edition sound research

Original synthesized stone impacts are implemented as a local fallback. No downloaded samples are bundled yet. Candidate recordings, individually verified CC0 on their source pages (2026-12-04):

- [clack.wav — schizoid2k](https://freesound.org/people/schizoid2k/sounds/107360/): game tiles hitting one another, 0.615 s.
- [Domino_sfx_moveTile — poenia](https://freesound.org/people/poenia/sounds/745028/): domino game sound, 0.428 s.
- [shuffle_.mp3 — UnycodeAdmin](https://freesound.org/people/UnycodeAdmin/sounds/705352/): real domino shuffle, 5.512 s.
- [Ceramic clack / glass hit — SamsterBirdies](https://freesound.org/people/SamsterBirdies/sounds/745291/): ceramic impact, 0.391 s.

Original downloads require login. Audition original samples before choosing; trim and level match locally, save provenance and CC0 license, bundle rather than hotlink. Preserve sound toggle and silence preference. Do not use proprietary game audio.

## Production art pass: coherent real domino recording set

UnycodeAdmin's [Domino Sounds](https://freesound.org/people/UnycodeAdmin/packs/39437/) is the preferred first audition: same recorder and source collection. Individual source pages explicitly list CC0.
- [dom_play.mp3](https://freesound.org/people/UnycodeAdmin/sounds/705347/) (0.223 s) — placement and opponent placement.
- [domino_draw.mp3](https://freesound.org/people/UnycodeAdmin/sounds/705348/) (3.214 s) — select isolated clicks for pickup and recall.
- [domino_ruffle.mp3](https://freesound.org/people/UnycodeAdmin/sounds/705350/) (3.318 s) — trim a short rack shuffle.
- [shuffle_.mp3](https://freesound.org/people/UnycodeAdmin/sounds/705352/) (5.512 s) — alternate shuffle material.

The original download links require a Freesound login. No recording has been acquired, auditioned, or installed. Do not claim this audio pass complete until the locally bundled recorded clips are tested, and do not silently substitute another synthesized effect.

## Integrated recording alternative (2026-12-04)

Kenney Casino Audio 1.1, CC0: https://kenney.nl/assets/casino-audio. Nine short recorded poker-chip impacts, not literal domino or mahjong recordings, were acquired from https://github.com/johnmorrisdotca/domino/blob/9754058f/src/sounds.ts, with provenance and individual source file mapping in https://github.com/johnmorrisdotca/domino/blob/9754058f/CREDITS.md. Upstream data blob c60e2eace9e5d1f9bc945bd769b1bd2c0c385328. AAC cuts are unchanged; audio module is local, with no external fetch. The source labels draw-1/2, lay-1/2/3, shuffle-1/2, knock-1/2 are preserved. Replaces synthesized tile effects. Playback variation, three-voice cap and immediate mute implemented. Must verify decode and actual listening experience; literal domino/mahjong recordings remain preferred if acquired. Do not mistake the AI-generated SFXMint catalogue for field recordings.

## Genuine domino foley — additional candidates

Macif, all explicitly CC0 at original Freesound pages, recorded with Rode M1 microphone:
- https://freesound.org/people/Macif/sounds/329098/ — 35.650 s, repeated tile-to-tile clacks; potential multiple impact variations.
- https://freesound.org/people/Macif/sounds/329099/ — 23.755 s, repeated table placements.
- https://freesound.org/people/Macif/sounds/329100/ — 12.202 s, additional table placements.
Original downloads require login. No audio acquired or auditioned from these pages yet. Prefer isolated dry impacts from one recording set, and compare against the integrated Kenney chip sounds.

## Compatibility and public preview acquisition

AAC decoded in WebKit, but the bundled open-source Chromium build failed the nine-buffer decode gate. FFmpeg installed explicitly in the conversion runner; conversion run 47302796064 succeeded, and all nine mono 44.1kHz/64kbps MP3 files were bundled at commit 25de1f9. The browser test now checks decode, actual source starts, nonrepeating playback, max three voices, and mute. Pending latest result; no claim of audible quality before listening.

Additional CC0 foley source: Detective_Lemons, https://freesound.org/people/Detective_Lemons/sounds/785585/ (mahjong tiles falling onto corkboard, 3.152s). The public preview acquisition workflow attempts only publicly exposed MP3/OGG preview URLs for the already licensed domino/mahjong candidates; account-only originals are not requested. Record source URL, preview URL, license and hash. Do not redistribute if provenance is not verified. Preview audio quality and trimming suitability must be assessed separately.

## Final recorded domino integration

The public preview acquisition workflow 47303278869 acquired all seven candidates. Preparation workflow 47303516790 succeeded; nine actual domino clips were trimmed, high-pass filtered, peak matched, faded and encoded locally. Source hashes and cut times are pinned in scripts/prepare-domino-cuts.py; the resulting manifest is in artifact 15825431760. The runtime audio data was replaced at a7a02ae. Macif and UnycodeAdmin are the recorded source artists; CC0 1.0. Detective_Lemons' mahjong recording was acquired for review but is not included in the runtime set. Prior Kenney chip alternatives are superseded. Browser retest and subjective listening approval remain separate gates.
