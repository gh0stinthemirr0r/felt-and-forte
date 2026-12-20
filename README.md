# Felt & Forte

**A piano studio for Windows · Public beta 0.3.0-beta.1 · By Aaron Stovall**

[Download the Windows x64 beta](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/download/v0.3.0-beta.1/Felt-and-Forte-0.3.0-beta.1-windows-x64.zip) · [Release notes and checksum](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/tag/v0.3.0-beta.1) · [Report a problem](https://github.com/gh0stinthemirr0r/felt-and-forte/issues)

Learn a two-bar melody, play a chord on an 88-key piano, or take a piece from its first rehearsal to a recital. Felt & Forte follows the notes you play, moves the hands above the keyboard and keeps your place when you leave. The piano, scores, artwork and progress records work offline.

![Amara plays a five-note D major chord. The pressed keys and five exposed hammers light up against black marble.](media/screenshots/09-hammers.png)

[Watch the hammer action with sound](media/hammers.mp4) · [Listen to the piano with and without the new tone controls](media/piano-tone.wav)

**In this beta** · 6 course stages · 48 lesson plans · 19 playable scores · 12 practice studios · 84 prompts · 3 hand guides

[First session](#first-session) · [The piano](#the-piano) · [Lessons](#lessons) · [On Demand](#on-demand) · [Recent Lessons](#recent-lessons) · [Grand gala](#grand-gala) · [Settings and storage](#settings-and-storage) · [Build and test](#build-and-test)

## First session

1. From the [beta release](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/tag/v0.3.0-beta.1), download **Felt-and-Forte-0.3.0-beta.1-windows-x64.zip**. Extract the ZIP and open **Felt-and-Forte.exe**. The executable is unsigned. The Windows x64 app uses the Microsoft Edge WebView2 Runtime.
2. Try the little keyboard under the player list. Press **A** for middle C. Choose **Play as a guest** for a temporary session or enter a name to keep your progress.
3. Choose **Start lesson**. Select **Hear it** to hear *Three little lights*. Play **A S D** and then **S D A**. That gives you C D E and D E C. Count four beats per bar, giving the third note two beats.
4. For an open keyboard, go to **Home → Free play** and hold **A D G** together for a C major chord.

| Choose a player | Return to a piece |
| --- | --- |
| ![Two local profiles, the guest option and a small playable keyboard](media/screenshots/01-players.png) | ![White marble Home with Across the page ready to resume, a daily goal and recent activities](media/screenshots/02-home-white.png) |

**Home** opens the current course piece at its saved bar. Start again for a fresh take, jump into a recent piece or open a warmup. **Today at the piano** counts completed takes with played notes toward a daily goal. Choose the avatar to switch players.

The screenshots in this guide come from the running production interface in Edge. The capture script creates example players and visits in a disposable profile. MIDI examples use a simulated input. Select any screenshot to inspect it at full size.

## The piano

### Free play and sustain

The studio view covers **C2–C6**. **All 88 keys** opens the full **A0–C8** keyboard. A note outside the current range expands the keyboard automatically. Release the outer notes to zoom back in. Practice starts with a wider **G1–G6** view.

| Full keyboard | Held notes and pedal |
| --- | --- |
| ![All 88 keys with a two-hand chord spanning the bass and treble](media/screenshots/10-all-88.png) | ![Julian plays a second chord while green marks show earlier pitches ringing under sustain](media/screenshots/11-sustain.png) |

The note display spells out the current pitches, including sharps and octave numbers. Hold **Space** or **Sustain**, play **Z B A**, then release the keys. Green marks show what the pedal holds. Play **D G K** over the ringing bass. The hands lift on key release while the sound continues. Release the pedal to damp the notes.

Use the mouse or touch to press the piano or drag across keys. **Hide shortcuts** clears the printed letters. **Release all keys** clears held notes and sustain in Free play. Moving focus away from the app also releases the inputs.

| Computer keys | Piano notes or action |
| --- | --- |
| Z X C V B N M | C3 D3 E3 F3 G3 A3 B3 |
| A S D F G H J | C4 D4 E4 F4 G4 A4 B4 |
| K L and the semicolon key | C5 D5 E5 |
| W E T Y U | C♯4 D♯4 F♯4 G♯4 A♯4 |
| O P | C♯5 D♯5 |
| Space | Sustain while the piano has focus |
| Escape | Close a dialog, return from practice or bring up the recital exit options |

### Hand guides

![The guide picker with Sofia playing a chord, Amara, Julian and Keys only available alongside the Hammers switch](media/screenshots/08-guides.png)

Open **Hand guide** beside the score or piano. Play into the preview while choosing **Amara**, **Julian**, **Sofia** or **Keys only**. The three guides use different skin textures. Your guide choice follows your player profile.

- **Press and release.** Hold A and G, then tap D. Watch the middle finger curl toward E as that key dips. The other notes stay down. Try A and K for an octave reach.
- **Suggested fingering.** With hints on, the guide favors the written finger where available. Seventeen playable scores include suggestions. *A far shore* and *The hidden line* rely on estimates.
- **Inferred fingering.** Free play uses the incoming pitches and previous pose. The model assumes uncrossed hands and a maximum reach of an octave per hand. **Partial fingering** means every pressed key still sounds and lights, while the hands illustrate a reachable subset.
- **What the hands know.** The app receives notes, velocity and pedal state. It has no camera input and cannot identify the fingers you actually use. The keyboard remains playable without WebGL 2.

### Exposed hammers

The [opening screenshot](media/screenshots/09-hammers.png) shows the optional action. Choose **Hammers** in Free play or Hand guide, or turn on **Exposed hammers** in Studio settings. The view starts hidden for each new player.

Each note has a separate felt hammer, shank and light. A harder MIDI strike travels faster and lights more brightly. The hammer rebounds while the key stays down. Repeating one note in a chord retriggers that hammer independently. **Reduced motion** keeps the held-note lights and removes the travel. The sound controls below work with either view.

### Sound and MIDI

![House grand controls for volume, middle C, hammer noise, sustain resonance and a connected simulated MIDI keyboard](media/screenshots/12-sound-midi.png)

Open **House grand** in the top bar or **Sound & MIDI** in Free play. Play computer keys or a connected MIDI keyboard while adjusting the sound. **Test C** holds middle C for a second and a half. Volume and mute affect the entire mix.

| Control | Starting level | What to listen for |
| --- | --- | --- |
| Hammer noise | 24% | Repeat a single note. Five synthesized felt and wood attacks vary between strikes. Velocity changes the brightness and strength. |
| Sustain resonance | 20% | Hold a note or use the pedal. A soft tone one octave below begins after 130 ms and swells gradually. The effect tapers in the lowest bass and high treble. |

Move either slider fully left to switch that layer off. In the [ten-second listening comparison](media/piano-tone.wav), the first five seconds use the original piano. The next five repeat the same three taps and rolled chord at the same gain with both layers at their defaults.

The grand uses 60 local stereo recordings at two dynamics. The player blends the dynamics by velocity and transposes nearby samples. It can use a synthesized fallback while recordings load. See the [piano and applause credits](licenses/piano.md).

**MIDI setup.** Connect the instrument, choose **Scan again**, then select the input by name. The header shows **MIDI in** while connected. Try a soft strike, a loud strike and the sustain pedal. The Windows app accepts note-on, note-off, velocity-zero releases and controller 64. Use **Disconnect input** to switch keyboards. Computer keys and MIDI can hold the same pitch independently.

## Lessons

### My Course

Each stage includes a warmup, six lessons and a recital. **Start** opens a playable score. **Read plan** opens the activity's goal, playing instructions, variation and listening check. You can read every plan in the beta. The guided bookmark advances through the interactive selection.

| Stage selection | A plan you can try at the piano |
| --- | --- |
| ![My Course lists the activities and available scores in the Two hands stage](media/screenshots/04-course.png) | ![Two bells lesson plan with a playing task and a listening check](media/screenshots/05-lesson-plan.png) |

| Stage | Interactive scores in this beta |
| --- | --- |
| 1 · First keys | *A quiet start*, *Three little lights*, *A longer sound*, *Skip a stone*, *Five white keys*, *A pocket of quiet*, *One, two, three*, *Paper lanterns* |
| 2 · Two hands | *Echo room*, *The lower C*, *Between the dots*, *Across the page*, *Small running feet* |
| 3 · Moving shapes | *The quiet crossing*, *Beyond five keys*, *A chord unfolds*, *Long and short* |
| 4 · Independence | Eight reading and practice plans |
| 5 · Artistry | *A far shore*, *The hidden line* |
| 6 · Concert studies | Eight reading and practice plans |

The [complete lesson plans](docs/Course/Lesson-Plans.md) describe all 48 activities. The beta follows one written musical line at a time. *A quiet start* uses equal beats, *Across the page* moves from one staff to the other and *A chord unfolds* practices the hands in turn. These are adapted versions of the longer activities.

### Listen, play and keep time

| Wait for me | Keep time |
| --- | --- |
| ![A held E4 with the matching score note, finger cue and keyboard position in Three little lights](media/screenshots/06-wait-for-me.png) | ![Playing the lower staff of Across the page with the loop and metronome enabled](media/screenshots/07-keep-time.png) |

- **Wait for me** highlights the current note and tracks its beats as you hold it. Release the expected pitch to move on. You can stop to find a key without racing the score. Written rests advance on the lesson clock.
- **Keep time** counts you in and advances against the selected tempo. Toggle the metronome for a continuing pulse. Use the minus and plus controls to adjust tempo in four-BPM steps within 36–168 BPM. A missed ending waits for another try.
- **Hear it** plays the selected passage. Stop early or listen to the end. Your saved cursor returns to the same note, and the demonstration earns no practice credit.
- **Loop this take** repeats the whole take or a chosen bar range. **Restart this version** begins another attempt. **Toggle hints** hides or restores finger numbers, note names and key cues. **Larger music** increases the score size.

| Listen to a demonstration | Read with fewer cues |
| --- | --- |
| ![Hear it plays The hidden line with a Stop control](media/screenshots/27-demo.png) | ![Enlarged staff with note hints and shortcut letters hidden in Keys only mode](media/screenshots/28-large-score.png) |

## On Demand

**Play along** puts the interactive scores in one library. Each row gives the activity type, suggested time and tempo. Select a title to play it, the information button to read its notes, or the star to pin it. A library visit has its own place in history, so you can explore another piece without moving your **My Course** bookmark.

| Browse the library | Search across activities |
| --- | --- |
| ![On Demand with the Play along list, practice studios and stars for favorite pieces](media/screenshots/14-library.png) | ![Results from searching the library for reading](media/screenshots/15-search.png) |

Search by title, goal, stage or activity type. Search also finds practice prompts by title, studio and task. Choose **Pinned pieces** for a shorter list of favorites. Unstar a piece to remove the pin while keeping its visits.

| Read before playing | Revisit a favorite |
| --- | --- |
| ![Notes for the Paper lanterns waltz with its Play this piece action](media/screenshots/17-piece-notes.png) | ![Pinned pieces collected across several course stages](media/screenshots/18-pinned.png) |

### Twelve practice studios

Open **Reading & memory → Musical reflexes** for a short challenge. Follow **Related lesson** to find the activity it draws on. Each of the 12 studios has seven prompts. A prompt is a practice idea, and some describe tools planned for later editions.

![The Musical reflexes prompt with a direct link to its related activity](media/screenshots/16-practice-prompt.png)

| Studios | What you can explore in their prompts |
| --- | --- |
| Reading & memory · Hands & Forte Vision | Finding notes, recalling phrases, planning hand movement |
| Listening & harmony · Writing music | Hearing relationships between notes and recording musical ideas on paper |
| Touch & expression · Ensemble & stage | Dynamics, articulation, pacing and preparing a performance |
| Recording & acoustics · Personal instructor | Listening back, room sound and questions to bring to a teacher |
| Family & teachers · Conservatory & legacy | Shared practice, milestones and longer-term repertoire goals |
| Performance insights · Piano setup & access | Reflecting on a take, adapting an exercise and choosing a comfortable setup |

See the [studio map](docs/Course/Studio-Map.md) or [searchable CSV index](docs/Course/Studio-Index.csv) for every prompt and course connection.

## Recent Lessons

A **take** is one attempt at a piece, a selected passage or a recital. **Recent Lessons** groups visits by date. Search by lesson or source, pick a calendar date, or filter for unfinished, finished or pinned work. **Reset** clears the filters.

| Find a visit | Resume the exact passage |
| --- | --- |
| ![Recent Lessons groups practice and recital visits under date headings](media/screenshots/19-recent.png) | ![Paper lanterns paused at the start of bar three with E4 up next](media/screenshots/20-resume.png) |

Try this with a named player. Open *Paper lanterns* from On Demand and play **A D G F**. Hold F for three beats, release it and choose **Save & return**. Open the visit and choose **Resume at bar 3**. The next note is E4. Finish with **D S D A**, holding A for three beats.

- **Resume** returns to the saved position with that take's tempo, score edition and hints. **Play again** or **Restart this version** keeps the earlier attempt.
- **Retry** uses the inclusive start and end bars you select. Turn on the loop to repeat a tricky join. Completing a bar retry leaves guided course progress alone.
- **Compare visits** lists the dates, pace, origin, hint settings and note counts for the same piece. Open a row for its details. The app saves these summaries without recording your performance.

| Compare attempts | Practice bars 2–3 |
| --- | --- |
| ![A comparison of practice and recital visits for Paper lanterns](media/screenshots/21-compare.png) | ![A retry limited to two bars of the waltz with the loop control on](media/screenshots/29-retry.png) |

## Grand gala

Choose **Grand gala** from Home, or **Perform from bar 1** on a visit. Select a piece under **Tonight’s program** and choose **Take the stage**. The lobby shows your name, the tempo and the length of the count-in. You can mute the applause before starting.

| Choose the program | Wait backstage |
| --- | --- |
| ![Backstage program for Paper lanterns with a selector for the recital piece](media/screenshots/22-program.png) | ![Grand gala lobby with the tempo, count-in and applause toggle](media/screenshots/23-lobby.png) |

**Begin when ready** starts a new recital at bar one. Follow the beat through the score. **Show hands** brings back the overhead guide. **Score only** hides the audience. Pause to take a break, or **Leave stage** to save the interrupted performance separately.

| Perform with the hall visible | Focus on the music |
| --- | --- |
| ![Playing Paper lanterns in front of the illustrated audience](media/screenshots/24-performance.png) | ![The hall hidden and the overhead keyboard visible during the recital](media/screenshots/30-score-only.png) |

Let the final note last its full written value. Release both the key and the pedal. After 1.5 seconds, the optional audience response begins. **Take a bow** returns Home, **Encore** opens the program again and **Review** opens the recap.

| Finish the recital | Review the take |
| --- | --- |
| ![Audience response with Take a bow, Encore and Review](media/screenshots/25-applause.png) | ![Recap with What was measured expanded, showing eight matching attacks](media/screenshots/26-review.png) |

**What was measured** shows matching note attacks, other attacks and any loops. A finished take records participation. It cannot certify timing accuracy, posture, hand choice or mastery. A recital keeps its own history and leaves your course bookmark intact.

## Settings and storage

| Black marble Home | Studio settings |
| --- | --- |
| ![Home in black marble with rose gold inlay and the current lesson ready to resume](media/screenshots/03-home-black.png) | ![Studio settings with marble choices, guide, hammers, sound, daily goal, larger music and quiet practice](media/screenshots/13-settings.png) |

- **Player preferences** include the hand guide, exposed hammers, pins, a daily goal of 1–12 takes, default hints for new takes, larger music and quiet practice. Quiet practice skips regular practice recaps and recital applause.
- **Studio preferences** include white or black marble, reduced motion, volume, hammer noise and sustain resonance. These are shared between saved players. Switch marble from the player screen with the sun or moon. Guest changes are temporary.
- **Local history** includes each saved score edition, its cursor, bar range, tempo, hint settings and summary counts. The desktop app stores `studio.sqlite3` and a rolling `studio.recovery.json` copy in `%LOCALAPPDATA%\studio.feltandforte.piano`. Close the studio before copying that folder for a backup. The development browser uses separate local storage.
- **Privacy** is local to the Windows account. Anyone using that account can select a saved player. The app has no profile passwords, cloud sync, microphone, camera or performance recording. Use Guest for a session without a saved practice diary.

### Beta feedback

Please [open an issue](https://github.com/gh0stinthemirr0r/felt-and-forte/issues) with the beta version, Windows version, steps to reproduce, what happened and what you expected. For playing issues include the input type, key or chord, tempo, guide, pedal state and MIDI model if applicable. Remove personal details from screenshots. Keep your studio database and recovery file private.

| If you encounter… | Try this |
| --- | --- |
| No sound | Open **House grand**, check mute and volume, then press **Test C**. Check the active Windows audio output. |
| MIDI input missing | Connect the controller, close any other application that is using it, scan again and select the device. |
| Missing hands or an incomplete chord | Check the selected guide and WebGL 2 availability. **Partial fingering** indicates the illustrated reach limit. |
| A take seems stuck | Check the highlighted note, release the key in Wait for me and release the pedal at the end of a recital. |
| A save warning | Keep the app open and use **Retry** when offered. If another window saved a newer version, reopen the studio to load it. |

**Current limits.** This beta targets Windows x64. There is no dedicated phone layout. Teacher review of the modeled hand movement, physical MIDI compatibility and end-to-end latency across devices remain open. The lesson player follows a single line. Chords are supported in Free play. The studio prompts include ideas for future tools, including recording, camera analysis and teacher functions.

## Build and test

The UI uses Svelte 5, TypeScript, Vite, Three.js and Web Audio. The Windows shell uses Tauri 2, Rust, WebView2, WinMM and SQLite. The application bundles its piano samples, fonts, scores and artwork.

For a Windows development machine, install Node.js 24 with npm, stable x64 MSVC Rust with rustfmt and Clippy, Visual Studio C++ build tools with a Windows SDK, Microsoft Edge and the WebView2 Runtime. Run the following in PowerShell from a checkout.

```powershell
npm.cmd ci
./scripts/verify.ps1
./scripts/package-beta.ps1
```

The [verification script](scripts/verify.ps1) stops on a failed check. It builds the web client before embedding it in `src-tauri/target/release/felt-and-forte.exe`. The [packager](scripts/package-beta.ps1) checks the Windows architecture and version, includes the player guide and notices, and verifies each archived file against its source. The ZIP and its SHA-256 file appear in `release/`.

| Command | Coverage |
| --- | --- |
| `npm.cmd run dev` | Local browser development with a separate practice history |
| `npm.cmd run check` | Svelte and TypeScript diagnostics |
| `npm.cmd test` | Course integrity, scores, hand assignment and movement, key geometry, hammers, samples, tone, preferences and transport |
| `npm.cmd run build` | Vite production bundle in `dist/` |
| `npm.cmd run overhead` | Simulated MIDI, pointer and computer inputs, chord contacts, lighting, key travel, range, pedal and focus loss |
| `npm.cmd run smoke` | Guest and named players, progress isolation, exact resume, timed recital and release behavior |
| `npm.cmd run mixer` | Offline rendering of taps, pedal resonance, attack, live levels, emergency stop and mute |
| `npm.cmd run beta` | Production bundle, preference persistence, guest rollback, demonstrations and conflicting saves. Run after the build. |
| `cargo test --locked --manifest-path src-tauri/Cargo.toml` | Native save recovery, MIDI events, application navigation and window sizing |
| `npm.cmd run screenshots` | Recreate the illustrated tour from the built client using temporary profiles in Edge |

[Windows CI](.github/workflows/ci.yml) runs verification and packaging on branch pushes, pull requests and manual runs. The workflow uploads a Windows ZIP and checksum for inspection. To verify a release download, compare the hash printed by PowerShell with the companion `.sha256` file.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Felt-and-Forte-0.3.0-beta.1-windows-x64.zip
```

### How the studio fits together

| Area | Source |
| --- | --- |
| Screens and interaction | [App](src/App.svelte), [styling](src/style.css), [shortcuts](src/keys.ts) |
| Music | [Activities and pieces](src/course.ts), [engraving](src/engrave.ts), [score](src/Score.svelte), [playback clock](src/transport.ts) |
| Hands and keyboard | [Overhead view](src/Overhead.svelte), [assignment](src/hands/assignment.ts), [joint poses](src/hands/pose.ts), [meshes](src/hands/anatomy.ts), [renderer](src/hands/render.ts) |
| Piano action and sound | [Hammer movement](src/hammers/strike.ts), [action rendering](src/hammers/render.ts), [sampler](src/audio.ts), [tone layers](src/tone.ts) |
| Desktop and progress | [Profiles](src/model.ts), [bridge](src/bridge.ts), [shell](src-tauri/src/main.rs), [MIDI](src-tauri/src/midi.rs), [SQLite](src-tauri/src/studio.rs) |

The [screenshot script](scripts/screenshots.mjs) controls the interface through real inputs. The [video script](scripts/preview.mjs) and [audio script](scripts/tone-preview.mjs) render scripted performances with the included piano samples. To recreate the two media clips, run `node scripts/preview.mjs --hammers` with FFmpeg available, then `node scripts/tone-preview.mjs`. The recordings are written to `release/preview/`. The copies displayed here live in `media/`.

## Author and credits

**Aaron Stovall** is the author of Felt & Forte. In the app, open **Studio settings → How to play & credits** for the playing guide and sound credits.

![Playing at the desk credits Aaron Stovall and lists the sound and type contributors](media/screenshots/31-credits.png)

The piano recordings are *Salamander Grand Piano v3* by Alexander Holm, distributed as MP3s by Jan Forst under CC BY 3.0. The applause is adapted from Amada44's CC0 concert recording. Bravura, Fraunces and DM Sans are used under the SIL Open Font License.

See [sound attribution and changes](licenses/piano.md), [artwork notes](licenses/art.md) and the [third-party notice inventory](licenses/README.md). The original application code has no open-source license assigned. Third-party components retain their own licenses.
