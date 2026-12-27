# Piano recordings and sound credits

Felt & Forte includes 557 individual note recordings from five instruments. Their licenses apply independently of the application. Keep the credits, license links and change notices with any redistributed recordings. The in-app copy is in `audio/credits.txt`.

## House grand

**Salamander Grand Piano v3**, recorded by **Alexander Holm** on a [Yamaha C5](https://sfzinstruments.github.io/pianos/salamander/).
The included recordings are distributed under [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). See the [license text](https://creativecommons.org/licenses/by/3.0/legalcode).

- [Original collection](https://archive.org/details/SalamanderGrandPianoV3) and [author, recording details and license](https://github.com/sfzinstruments/SalamanderGrandPiano).
- [MP3 distribution by Jan Forst](https://github.com/darosh/samples-piano-mp3). The files came from [velocity layer 5](https://registry.npmjs.org/@audio-samples/piano-mp3-velocity5/-/piano-mp3-velocity5-1.0.5.tgz) and [velocity layer 13](https://registry.npmjs.org/@audio-samples/piano-mp3-velocity13/-/piano-mp3-velocity13-1.0.5.tgz), both version 1.0.5. Only the recordings are included.

The 60 stereo MP3s cover every third semitone from A0 through C8 at two dynamics. The original MP3 bytes are unchanged.

## Concert grand

**Steinway B** from the [Versilian Community Sample Library](https://github.com/sgossner/VCSL) by **Versilian Studios LLC**, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). The [source folder](https://github.com/sgossner/VCSL/tree/7f9e4b50cf48d03092cbcb8091c77bc67cd81409/Chordophones/Zithers/Grand%20Piano%2C%20Steinway%20B/NoSus) contains close-mic recordings with the pedal up. We encoded all 42 pitches at layers 2, 3 and 4 as 126 full-length stereo Ogg Vorbis files using libvorbis quality 7.

## Felt piano

**Fuchs & Möhr upright**, recorded by **Tom Guder**. The [author’s Polyphone post](https://www.polyphone.io/en/forum/your-creations/850-acoustic-felt-piano-upright-fuchs-mohr) dedicates the stereo WAV samples to the public domain. Each key from A0 to C8 has piano, mezzo and forte recordings. We encoded all 264 in stereo Ogg Vorbis using libvorbis quality 7 and apply per-note tuning corrections during playback.

Source archive `FuchsUndMoehrSamplesWAV16bit.zip` has SHA-256 `d460f7d58249acbcc53c4be82e66ca920e914e43db27a398794dd52605e612a9`.

## Studio upright

[FreePats Upright Piano KW](https://freepats.zenvoid.org/Piano/acoustic-grand-piano.html#UprightKW), version 2022-02-21, [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/). **Gonzalo and Roberto** recorded a Kawai upright in January 2017. Roberto edited the samples. We kept 65 stereo FLACs unchanged from the [two-layer bank](https://freepats.zenvoid.org/Piano/UprightPianoKW/UprightPianoKW-SFZ+FLAC-20220221.7z), omitting the out-of-tune `B0vH.flac`. Playback uses the supplied sustain loops and adjusts tuning across the keyboard.

## Electric piano

**Wurlitzer EP200 Electric Piano v1.1** by **Greg Sullivan**, recorded from [his EP203W](https://www.sullivang.net/wurlitzer-ep203w-electric-piano-for-gigasampler-gigastudio). **kinwie** prepared the SFZ mapping and fixes. The [SFZ distribution](https://github.com/sfzinstruments/GregSullivan.E-Pianos) is licensed under [Creative Commons Attribution 3.0 Unported](https://creativecommons.org/licenses/by/3.0/) ([license text](https://creativecommons.org/licenses/by/3.0/legalcode)). We kept [all 42 FLAC files](https://github.com/sfzinstruments/GregSullivan.E-Pianos/tree/master/Wurlitzer%20EP200) unchanged and use their embedded loop points and the SFZ tuning at playback.

## Preparation and playback

Filenames give the MIDI note and velocity layer. For example, `60v5.mp3` is C4 at layer 5. Each instrument also includes a 16-bit `*-attacks.flac` made by joining the starts of the notes at half gain for headroom, padding shorter notes with silence. These excerpts span 1.2 seconds for House grand, 1.5 seconds for Concert grand, 2 seconds for Felt piano, 0.9 seconds for Studio upright and 0.6 seconds for Electric piano. They carry the same credits and terms as their source recordings.

The player skips leading silence, sets levels, transposes between recorded pitches, blends dynamics and fades released notes. It can synthesize a fallback tone during startup or a loading failure. The metronome, optional hammer noise and lower-octave resonance are synthesized locally.

The comparison in `piano-voices.wav` uses a middle C from each source in the order credited above. It includes the described pitch, level and release adjustments. The preview soundtracks in `overhead.mp4`, `hammers.mp4` and `piano-tone.wav` use the House grand recordings with playback adjustments. The hammer video and the second half of the listening comparison also include synthesized hammer noise and a lower octave.

The application builds from the bundled assets. To regenerate them offline, `scripts/import-pianos.py` takes four local source directories in order — Steinway `NoSus`, Fuchs & Möhr WAVs, Upright Piano KW and Wurlitzer EP200. It also reads the existing House grand MP3s. This optional import uses Python 3.11, NumPy, SoundFile and FFmpeg with libvorbis.

## Optional recital applause

[Sound Effects – Applause after a concert](https://commons.wikimedia.org/wiki/File:Sound_Effects_-_Applause_after_a_concert.ogg) by Amada44, 17 April 2014, was dedicated to the public domain under [CC0 1.0 Universal](https://creativecommons.org/publicdomain/zero/1.0/). The 5.95-second `audience.wav` mixes two excerpts of that mono recording, beginning at 3.2 and 38 seconds, into stereo. It is resampled to 32 kHz, converted to 16-bit PCM and faded in and out. No piano recordings are part of this effect.
