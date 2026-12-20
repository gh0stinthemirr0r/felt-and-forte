# House grand recordings

**Salamander Grand Piano v3**, recorded by **Alexander Holm**.
The included recordings are distributed under [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). See the [license text](https://creativecommons.org/licenses/by/3.0/legalcode).

- [Original collection](https://archive.org/details/SalamanderGrandPianoV3) and [author, recording details and license](https://github.com/sfzinstruments/SalamanderGrandPiano).
- [MP3 distribution by Jan Forst](https://github.com/darosh/samples-piano-mp3). The files came from [velocity layer 5](https://registry.npmjs.org/@audio-samples/piano-mp3-velocity5/-/piano-mp3-velocity5-1.0.5.tgz) and [velocity layer 13](https://registry.npmjs.org/@audio-samples/piano-mp3-velocity13/-/piano-mp3-velocity13-1.0.5.tgz), both version 1.0.5. Only the recordings are included.

## Selection and playback

Felt & Forte uses 60 stereo MP3 files, covering every third semitone from A0 through C8 at two recorded dynamics. The original MP3 bytes are unchanged. The filenames use the MIDI note number instead of pitch spelling, so `60v5.mp3` is C4 at layer 5. The player skips leading silence, adjusts level, transposes between samples, blends dynamics and shapes the release at playback. The fallback tone and metronome are synthesized locally.

The preview soundtracks in `overhead.mp4`, `hammers.mp4` and `piano-tone.wav` use the credited recordings above with playback adjustments. The hammer video and the second half of the listening comparison also mix in synthesized hammer noise and a lower octave.

The sample license applies to the recordings independently of the application. Retain attribution, license and change notices when redistributing the recordings. The installed copy of the credit is in `audio/credits.txt`.

## Optional recital applause

[Sound Effects – Applause after a concert](https://commons.wikimedia.org/wiki/File:Sound_Effects_-_Applause_after_a_concert.ogg) by Amada44, 17 April 2014, was dedicated to the public domain under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The 5.95-second `audience.wav` mixes two excerpts of that mono recording, beginning at 3.2 and 38 seconds, into stereo. It is resampled to 32 kHz, converted to 16-bit PCM and faded in and out. No piano recordings are part of this effect.
