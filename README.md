# Felt & Forte

**An offline piano studio for Windows · By Aaron Stovall**

**Public beta 0.4.0-beta.1** · [Download for Windows x64](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/download/v0.4.0-beta.1/Felt-and-Forte-0.4.0-beta.1-windows-x64.zip) (ZIP, 270 MB) · [Release notes](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/tag/v0.4.0-beta.1) · [SHA-256](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/download/v0.4.0-beta.1/Felt-and-Forte-0.4.0-beta.1-windows-x64.zip.sha256) · [Report a problem](https://github.com/gh0stinthemirr0r/felt-and-forte/issues)

Plug in a MIDI keyboard or play with your computer keys. Follow the score, see which note you hit and watch the overhead hands suggest a fingering. Practice at your own pace or play a recital, then pick up where you left off.

![Amara plays a five-note D major chord. The pressed keys and five exposed hammers light up against black marble.](media/screenshots/09-hammers.png)

[Hear the five pianos](media/piano-voices.wav) · [Watch the 3D hands in motion](media/hands/openpiano.mp4) · [Compare hammer noise and resonance](media/piano-tone.wav)

### New in 0.4

- **Five recorded pianos.** [Sound & MIDI](#sound-and-midi) offers two grands, a felt upright, a studio upright and an electric piano. All 557 note samples are included. No plugins or sample downloads are required.
- **Your keyboard on screen.** [Connect automatically](#meet-your-piano) detects the MIDI input. Play the two end keys once to save the full range. Hide the computer letters when you prefer a clean keyboard.
- **A closer look at technique.** [Overhead 3D hands](#hand-guides) respond to notes and chords. [Magnify passage](#a-closer-view) shows a close-up while keeping the entire keyboard visible.
- **Help finding the right note.** [Practice feedback](#practice-feedback) gives the direction and distance to a missed pitch. For shorter keyboards, the score marks [octave changes](#when-a-passage-goes-beyond-your-keys).

**Included** · 6 course stages · 48 lesson plans · 19 playable scores · 12 practice studios · 84 prompts · 3 hand guides

[First session](#first-session) · [Meet your piano](#meet-your-piano) · [Keyboard letters](#show-or-hide-computer-keys) · [Hand guides](#hand-guides) · [Sound & MIDI](#sound-and-midi) · [Practice feedback](#practice-feedback) · [Lessons](#lessons) · [On Demand](#on-demand) · [Recent Lessons](#recent-lessons) · [Grand gala](#grand-gala) · [Settings and storage](#settings-and-storage) · [Build and test](#build-and-test)

## First session

1. Download the Windows x64 ZIP above and [verify the download](#verify-the-download). Extract the whole folder and open **Felt-and-Forte.exe**. Keep the included guide and licenses alongside the app. The portable executable is unsigned and uses the Microsoft Edge WebView2 Runtime.
2. Try the little keyboard under the player list. Press **A** for middle C. Choose **Play as a guest** for a temporary session or enter a name to keep your progress.
3. Choose **Start lesson**. Select **Hear it** to hear *Three little lights*. Play **A S D** and then **S D A**. That gives you C D E and D E C. Count four beats per bar, giving the third note two beats.
4. For an open keyboard, go to **Home → Free play** and hold **A D G** together for a C major chord. Open **Sound & MIDI** and choose **Test C** to compare instruments.

**Upgrading from 0.3?** Close the previous version. Back up your [local studio folder](#settings-and-storage), extract the new ZIP into a fresh folder and launch the new executable under the same Windows account. Progress is stored separately from the executable.

| Choose a player | Return to a piece |
| --- | --- |
| ![Two local profiles, the guest option and a small playable keyboard](media/screenshots/01-players.png) | ![White marble Home with Across the page ready to resume, a daily goal and recent activities](media/screenshots/02-home-white.png) |

**Home** opens the current course piece at its saved bar. Start again for a fresh take, jump into a recent piece or open a warmup. **Today at the piano** counts completed takes with played notes toward a daily goal. Choose the avatar to switch players.

The screenshots in this guide come from the running production interface in Edge. The capture script creates example players and visits in a disposable profile. MIDI examples use a simulated input. Select any screenshot to inspect it at full size.

## The piano

### Meet your piano

If you have a 61-key instrument, you should see all 61 keys in their playing order, with the same first and last notes. A keyboard starting on G1 ends on G6. A keyboard starting on C2 ends on C7. Both have 61 keys. The two notes at the ends tell the studio where to put middle C, the black keys and your hands.

**With MIDI**

1. Plug in the keyboard before or after entering the studio. Look for **MIDI in** at the top. With several inputs, select your keyboard in **Sound & MIDI**. Set transpose and octave shift to zero, then choose **Meet your piano**.
2. Choose **Play the ends**. Play and release the far-left key, then the far-right key, one at a time. The setup listens for key presses and ignores releases and the pedal. An equal or lower second note prompts you to try again. **Start over** clears both ends.
3. Check the highlighted ends, note names and total count in the preview. Choose **Save keyboard**, then open **Free play**. Try the two ends again. Both should light at the edges of the displayed keyboard.

| MIDI setup | Manual setup |
| --- | --- |
| ![An example MIDI input has played G1 and G6, confirming a 61-key instrument.](media/screenshots/35-play-the-ends.png) | ![Meet your piano shows a 61-key keyboard with the lowest and highest keys highlighted, from C2 to C7.](media/screenshots/32-keyboard-setup.png) |

**Without MIDI**, open **Meet your piano** and set the size yourself. With a connected input, select **Choose manually** to use the same controls. Presets cover **25, 32, 37, 49, 61, 73, 76, 88 and 97 keys**. Check **Lowest note** and **Highest note** even after choosing a preset. **Custom** accepts any two ascending MIDI notes from 0 to 127, including black keys. Middle C is C4, MIDI 60. With an acoustic piano, you can match the layout and play along using the screen or computer keyboard. The app receives no sound from the room.

**What is automatic?** The Windows app detects a connected input and watches for newly attached keyboards while you play. In the browser, allow MIDI access once in **Sound & MIDI**. Standard MIDI note messages report pitches and velocity. To learn the physical range, the studio asks for both end keys and assumes every semitone between them is available. It recalls the range by input name. Duplicate names are numbered in scan order, so check the range if you reconnect identical models in a different order.

The size chosen without a connected input is the fallback for unconfigured devices. Reopen setup from **Studio settings** or the key count beside the piano to change it. Once you save a range, playing outside it shows a warning and leaves the displayed keys in place. Check transpose, octave shift and keyboard splits if this happens. A split or remapped controller can send notes that differ from the physical key labels.

### A closer view

The main keyboard keeps the whole instrument visible. Its keys scale to the window, so their physical width depends on your monitor. **Full screen** gives the instrument more room. Choose **Exit full screen** or press **Escape** to leave it.

**Magnify passage** adds a second, playable row below the full keyboard on instruments with at least 23 keys. In a lesson it follows the current measure. In Free play it follows your latest notes. Both rows share the same hand movements, key presses, corrections and pedal state. Try a wide chord and use the full row to see any notes beyond the close-up. **Hide magnifier** returns to one row.

![The full-screen lesson shows Amara playing middle C on the 61-key keyboard and in the larger passage below it.](media/screenshots/34-passage-magnifier.png)

In practice, drag the divider below the score up for larger keys or down for more music. With keyboard focus on the divider, use **↑** and **↓**. Double-click the divider or press **Home** or **Enter** while it has focus to restore the default split.

### Free play and sustain

Before you save a range, the virtual keyboard starts with **61 keys from C2 to C7**. **All 88 keys** opens **A0–C8**. Playing past the initial limits expands the virtual view automatically. Release the outer keys, then choose **Zoom in** to return to the smaller view.

| Full keyboard | Held notes and pedal |
| --- | --- |
| ![All 88 keys with a two-hand chord spanning the bass and treble](media/screenshots/10-all-88.png) | ![Julian plays a second chord while earlier pitches ring under sustain](media/screenshots/11-sustain.png) |

The note display spells out the current pitches, including sharps and octave numbers. Hold **Space** or **Sustain**, play **Z B A**, then release the keys. Blue marks show what the pedal holds. Play **D G K** over the ringing bass. The hands lift on key release while the sound continues. Release the pedal to damp the notes.

Use the mouse or touch to press the piano or drag across keys. **Release all keys** clears held notes and sustain in Free play. Moving focus away from the app also releases the inputs.

### Show or hide computer keys

Choose **Hide shortcuts** below the piano or clear **Show computer keyboard letters on piano keys** in **Studio settings**. The letters disappear in Free play, lessons, the magnifier, hand guide and recitals. Octave markers, played notes and hand guidance remain visible.

| Computer letters visible | The same C major chord with letters hidden |
| --- | --- |
| ![Felt piano with computer shortcuts printed on the keys as the guide plays C4, E4 and G4](media/screenshots/37-shortcuts-visible.png) | ![Felt piano holding the same chord with only the octave markers and active notes on the keys](media/screenshots/38-shortcuts-hidden.png) |

Choose **Show shortcuts** to bring the letters back. Each player’s choice is saved locally. Guest changes last for the session. Computer keys still work with the letters hidden. They keep their pitches, so a small instrument may include only some of them.

| Computer keys | Piano notes or action |
| --- | --- |
| Z X C V B N M | C3 D3 E3 F3 G3 A3 B3 |
| A S D F G H J | C4 D4 E4 F4 G4 A4 B4 |
| K L and the semicolon key | C5 D5 E5 |
| W E T Y U | C♯4 D♯4 F♯4 G♯4 A♯4 |
| O P | C♯5 D♯5 |
| Space | Sustain while the piano has focus |
| Escape | Close a dialog, exit full screen, return from practice or bring up the recital exit options |

### Hand guides

![The guide picker with Sofia playing a chord, Amara, Julian and Keys only available alongside the Hammers switch](media/screenshots/08-guides.png)

Open **Hand guide** beside the score or piano. Play into the preview while choosing **Amara**, **Julian**, **Sofia** or **Keys only**. The three guides share [OpenPiano’s 3D hand model and animation system](#author-and-credits) with different skin tones. Your guide choice follows your player profile.

After [connecting your MIDI keyboard](#meet-your-piano), open **Free play**. The overhead keyboard mirrors the keys you press and release in real time. The guide estimates which fingers could play those notes. The MIDI note messages tell the studio the pitch and velocity, but they don’t identify your fingers.

[Watch the 8-second hand demonstration](media/hands/openpiano.mp4) from the 61-key view. The silent recording uses simulated MIDI. Watch the bass note stay down while the other hand plays five notes, then look for the move onto F♯ and the fingers lifting as the chord ends.

- **Press and release.** Hold A and G, then tap D. Watch the finger joints bend as the fingertip presses E. The other notes stay down. On release, the finger follows the rising key before relaxing.
- **Octaves and chords.** Play A and K together for an octave. Watch the wrist turn as the thumb and little finger reach apart. Try A, D, G and K together for C–E–G–C. In Free play the guides can share a wide chord between both hands. Try S, T and H together to see the hand move forward for F♯.
- **Suggested fingering.** With hints on, the guide favors the written finger where available. Seventeen playable scores include suggestions. *A far shore* and *The hidden line* rely on estimates.
- **Inferred fingering.** Free play uses the incoming pitches and previous pose. The model assumes uncrossed hands and a maximum reach of an octave per hand. **Partial fingering** means every pressed key still sounds and lights, while the hands illustrate a reachable subset.
- **Keys only.** Choose this view to hide the hands while keeping note feedback. It also works without WebGL 2. If a graphics reset interrupts your session, **Retry hands** reloads the guide without disconnecting MIDI.

Try these chords from rest. In the second example, the left thumb takes middle C so the right hand can stay over E, G and the upper C. If you hold the bass first and add the other notes one by one, the guide can choose a different split to keep the held keys under your fingers.

| C4–E4–G4–C5 alone | With C3 and G3 in the bass |
| --- | --- |
| ![Left index plays C4 while the right hand plays E4, G4 and C5](media/hands/shared.png) | ![Left hand plays C3, G3 and C4 while the right hand plays E4, G4 and C5](media/hands/occupied.png) |
| The left index plays middle C. | The left little finger, index and thumb play the lower three notes. |

### Exposed hammers

The [opening screenshot](media/screenshots/09-hammers.png) shows the optional action. Choose **Hammers** in Free play or Hand guide, or turn on **Exposed hammers** in Studio settings. The view starts hidden for each new player.

Each note has a separate felt hammer, shank and light. A harder MIDI strike travels faster and lights more brightly. The hammer rebounds while the key stays down. Repeating one note in a chord retriggers that hammer independently. **Reduced motion** keeps the held-note lights and removes the travel. The sound controls below work with either view.

### Sound and MIDI

![Sound and MIDI with the piano selector, middle C test, tone controls and an automatically connected simulated keyboard](media/screenshots/12-sound-midi.png)

Open the piano icon in the top bar or **Sound & MIDI** in Free play. Pick a sound and press **Test C** to hear middle C for a second and a half. Try soft and firm strikes on your keyboard. Changing the sound affects new notes. Held and pedaled notes finish with their original tone. Volume and mute affect the entire mix.

| Piano sound | What to listen for |
| --- | --- |
| House grand | Yamaha C5 · The original stereo grand with two blended dynamics |
| Concert grand | Steinway Model B · Three close-miked dynamics with a long, open decay |
| Felt piano | Fuchs & Möhr · A felt upright recorded at three dynamics on every one of its 88 keys |
| Studio upright | Kawai · Two dynamics recorded from the player’s seat |
| Electric piano | Wurlitzer EP203W · Reed tone that bites on harder strikes, with up to four recorded dynamics |

[Compare the five pianos](media/piano-voices.wav) in table order. Each plays the same middle C at MIDI velocity 85, with the hammer and resonance controls off. All five use separate recordings and work offline without plugins. Sound and MIDI preferences are shared by the studio. A guest can experiment without changing saved preferences.

| Control | Starting level | What to listen for |
| --- | --- | --- |
| Hammer noise | 24% | Repeat a single note. Five synthesized felt and wood attacks vary between strikes. Velocity changes the brightness and strength. |
| Sustain resonance | 20% | Hold a note or use the pedal. A soft tone one octave below begins after 130 ms and swells gradually. The effect tapers in the lowest bass and high treble. |

Move either slider fully left to switch that layer off. In the [ten-second listening comparison](media/piano-tone.wav), the first five seconds use the original piano. The next five repeat the same three taps and rolled chord at the same gain with both layers at their defaults.

The sampler keeps the first 0.6 to 2 seconds of each of the 557 recordings ready for fast playing and decodes the longer tails as needed. Velocity selects the recorded strike. Notes between sampled pitches or outside the recorded range use a nearby recording from the same piano, shifted to the played pitch. If no suitable sample is ready at startup or an asset fails, a synthesized practice tone keeps the keyboard responsive. See the [piano and applause credits](licenses/piano.md).

**Connect automatically** is on by default. The Windows app checks for inputs in the background every 800 ms. It opens a sole input and leaves an active connection in place when another controller appears. With several inputs, it uses your last explicit choice or a single recognized keyboard. If the choice is ambiguous, select the input by name. Unplugging the active keyboard releases its notes and pedal. Plug it back in to reconnect.

Use **Disconnect input** to stay disconnected while the device remains plugged in. Turn off **Connect automatically** if you prefer to select inputs yourself. **Scan again** is available for troubleshooting. The Windows app accepts note-on, note-off, velocity-zero releases and controller 64. Computer keys and MIDI can hold the same pitch independently.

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

### Practice feedback

Try the first note of *Three little lights* in **Wait for me** with hints on. The target is middle C. Press **S** for D4. The key turns coral and the cue points two keys to the left, past C♯4 to C4. Release S and press **A**. The matching C4 turns emerald. Release A to advance to D4.

![D4 is marked with a coral cross while the rose gold target and a two-key correction point to C4.](media/screenshots/33-live-correction.png)

| Mark on the keyboard | What it tells you |
| --- | --- |
| Rose gold | The next pitch to find while hints are on |
| Emerald and a check mark in the cue | Your attack matched the expected pitch |
| Coral and a cross in the cue | You played a different pitch. With hints on, follow the direction and count every key, including black keys. Octave differences are named directly. |
| Blue mark | You released the key while the pedal keeps the pitch ringing |

In **Keep time**, listen for the count-in and play to the beat. The cue compares pitches at the moment you strike. Turning hints off hides the target and corrective direction so you can read the staff yourself. The keys still show what you played. Free play has no expected notes, and recital mode leaves out live corrections.

### When a passage goes beyond your keys

The studio checks the notes in your selected bars. If the written pitches fit, it uses them. Otherwise it tries moving the whole passage by the fewest octaves that will fit. If necessary, it shifts individual bars by whole octaves, keeping the intervals within each bar intact. Watch for a change at a bar line.

The staff keeps its written positions and marks each shift above the bar. The note names, **Hear it**, hands and pitch checks follow the register you should play. For example, a written C3 marked **1 oct. up** asks for C4. Your saved edition stays intact when you change keyboards.

![A custom keyboard ending at B3 moves Three little lights down one octave. The second note is now D3.](media/screenshots/36-octave-adjustment.png)

To play the written register, select **Original on virtual 88**. If a single bar still cannot fit, the studio shows the required range and waits. Choose **Change range** to correct the setup or **Use virtual 88 for this take** to play the original score on screen. The temporary keyboard leaves your saved range intact.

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

**Begin when ready** starts a new recital at bar one. Follow the beat through the score. A configured keyboard stays visible with the same range and octave adjustments as in practice. **Show hands** brings back the overhead guide. **Score only** hides the audience. Pause to take a break, or **Leave stage** to save the interrupted performance separately.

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

- **Player preferences** include computer-key labels, the hand guide, exposed hammers, pins, a daily goal of 1–12 takes, default hints for new takes, larger music and quiet practice. Quiet practice skips regular practice recaps and recital applause.
- **Studio preferences** include keyboard ranges, MIDI input names, automatic connection, piano sound, white or black marble, reduced motion, volume, hammer noise and sustain resonance. These are shared between saved players. Switch marble from the player screen with the sun or moon. Guest changes are temporary.
- **Local history** includes each saved score edition, its cursor, bar range, tempo, hint settings and summary counts. The desktop app stores `studio.sqlite3` and a rolling `studio.recovery.json` copy in `%LOCALAPPDATA%\studio.feltandforte.piano`. Close the studio before copying that folder for a backup. The development browser uses separate local storage.
- **Privacy** is local to the Windows account. Anyone using that account can select a saved player. The app has no profile passwords, cloud sync, microphone, camera or performance recording. Use Guest for a session without a saved practice diary.

### Beta feedback

Please [open an issue](https://github.com/gh0stinthemirr0r/felt-and-forte/issues) with the beta version, Windows version, steps to reproduce, what happened and what you expected. For playing issues include the input type, key or chord, tempo, guide, pedal state and MIDI model if applicable. Remove personal details from screenshots. Keep your studio database and recovery file private.

| If you encounter… | Try this |
| --- | --- |
| No sound | Open **Sound & MIDI**, check mute and volume, then press **Test C**. Check the active Windows audio output. |
| MIDI input missing | Check **Connect automatically**, power and the USB data cable. Close any app using the port, then choose **Scan again** and select the input. |
| Correct key count, wrong notes | Set transpose and octave shift to zero. Check the starting pitch, then use **Meet your piano → Play the ends** again. |
| Keyboard looks too small | Choose **Full screen** and **Magnify passage**. In practice, drag the divider upward to give more space to the piano. |
| Missing hands or an incomplete chord | Check the selected guide and WebGL 2 availability. **Partial fingering** indicates the illustrated reach limit. |
| A take seems stuck | Check the highlighted note, release the key in Wait for me and release the pedal at the end of a recital. |
| A save warning | Keep the app open and use **Retry** when offered. If another window saved a newer version, reopen the studio to load it. |

**Current limits.** This beta targets Windows x64. There is no dedicated phone layout. Teacher review of the modeled hand movement, physical MIDI compatibility and end-to-end latency across devices remain open. The lesson player follows a single line. Chords are supported in Free play. The studio prompts include ideas for future tools, including recording, camera analysis and teacher functions.

## Verify the download

Download the [Windows ZIP](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/download/v0.4.0-beta.1/Felt-and-Forte-0.4.0-beta.1-windows-x64.zip) and its [SHA-256 file](https://github.com/gh0stinthemirr0r/felt-and-forte/releases/download/v0.4.0-beta.1/Felt-and-Forte-0.4.0-beta.1-windows-x64.zip.sha256). In the download folder, run these commands in PowerShell. The two hashes should match, ignoring capitalization. If they differ, discard the ZIP and download it again.

```powershell
Get-FileHash -Algorithm SHA256 -LiteralPath .\Felt-and-Forte-0.4.0-beta.1-windows-x64.zip | Select-Object -ExpandProperty Hash
Get-Content -LiteralPath .\Felt-and-Forte-0.4.0-beta.1-windows-x64.zip.sha256
```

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
| `npm.cmd test` | Course integrity, scores, octave adjustments, input profiles, hand movement, key geometry, hammers, samples, tone, preferences, transport and publication checks |
| `npm.cmd run build` | Vite production bundle in `dist/` |
| `npm.cmd run overhead` | Simulated MIDI, pointer and computer inputs, chord contacts, lighting, key travel, range, pedal and focus loss |
| `npm.cmd run test:openpiano` | After building, verify the local hand mesh, visible hand movement, rapid MIDI attacks, pedal release, synchronized magnifier and recovery to Keys only after a graphics reset in Edge |
| `node scripts/hand-study.mjs --production --out current` | After building, capture all three guides, a scale, key presses and releases, black keys and two ways to play C–E–G–C in `release/preview/study/current/`. Add `--quick` for the resting pose and the two chord views. |
| `node scripts/preview.mjs --hands` | Render a 12-second close-up at 50 frames per second with piano audio and verify the fingertip contacts at each change. Requires FFmpeg. |
| `npm.cmd run keyboard-setup` | Simulated MIDI calibration, all presets, custom endpoints, reconnects, guest changes, pitch corrections and hand contacts across 0–127 |
| `npm.cmd run mirror` | Full keyboard, magnifier, full screen, adjustable score, octave changes and temporary virtual piano. Run after the build. |
| `npm.cmd run smoke` | Guest and named players, progress isolation, exact resume, timed recital and release behavior |
| `npm.cmd run mixer` | Offline rendering of taps, pedal resonance, attack, live levels, emergency stop and mute |
| `npm.cmd run test:voices` | Compare all five voices at matched levels and check switching during sustain. Add `-- --demo` to render a stereo middle C comparison. |
| `npm.cmd run test:samples` | Decode all 557 recordings in Edge, compare their attacks to the full files and verify that held notes continue smoothly. |
| `npm.cmd run test:hotplug` | After building, simulate device arrivals, removal, reconnect, busy ports, input choice, voice selection and guest settings in Edge. |
| `npm.cmd run beta` | Production bundle, preference persistence, guest rollback, demonstrations and conflicting saves. Run after the build. |
| `cargo test --locked --manifest-path src-tauri/Cargo.toml` | Native save recovery, MIDI events, application navigation and window sizing |
| `npm.cmd run screenshots` and `npm.cmd run mirror -- --screenshots` | Recreate the illustrated tour and the keyboard setup, correction and magnifier views from the built client using temporary profiles in Edge |

[Windows CI](.github/workflows/ci.yml) runs verification and packaging on branch pushes, pull requests and manual runs. The workflow uploads a Windows ZIP and its own checksum for inspection.

### How the studio fits together

| Area | Source |
| --- | --- |
| Screens and interaction | [App](src/App.svelte), [styling](src/style.css), [shortcuts](src/keys.ts) |
| Keyboard setup and practice | [Meet your piano](src/MeetPiano.svelte), [instrument ranges](src/instruments.ts), [keyboard views](src/keyboardView.ts), [octave adjustments and feedback](src/practiceRange.ts) |
| Music | [Activities and pieces](src/course.ts), [engraving](src/engrave.ts), [score](src/Score.svelte), [playback clock](src/transport.ts) |
| Hands and keyboard | [Overhead view](src/Overhead.svelte), [finger assignment](src/hands/assignment.ts), [live motion](src/hands/motion.ts), [OpenPiano animation and skinning](src/hands/openpiano/), [renderer](src/hands/render.ts) |
| Piano action and sound | [Hammer movement](src/hammers/strike.ts), [action rendering](src/hammers/render.ts), [sampler](src/audio.ts), [tone layers](src/tone.ts) |
| Desktop and progress | [Profiles](src/model.ts), [bridge](src/bridge.ts), [shell](src-tauri/src/main.rs), [MIDI](src-tauri/src/midi.rs), [SQLite](src-tauri/src/studio.rs) |

To recreate the media after building the client, run `node scripts/motion-preview.mjs` for the [hand demonstration](media/hands/openpiano.mp4), `node tests/piano-voices.mjs --demo` for the [five piano voices](media/piano-voices.wav) and `node scripts/tone-preview.mjs` for the [hammer and resonance comparison](media/piano-tone.wav). The video requires FFmpeg with libx264. All three commands write their output to `release/preview/`.

## Author and credits

**Aaron Stovall** is the author of Felt & Forte. In the app, open **Studio settings → How to play & credits** for the playing guide and credits.

![Playing at the desk credits Aaron Stovall and the hand model, sound and type contributors](media/screenshots/31-credits.png)

The overhead guides use [OpenPiano](https://github.com/qiao/openpiano) by the OpenPiano Contributors. Its [hand mesh](public/art/openpiano/hand.dat) is based on Dan Ulrich’s *Hand - Realistic* from Blender Studio (CC0). Felt & Forte adapts OpenPiano’s [MIT-licensed](licenses/OpenPiano.txt) hand animation and rendering code to follow live notes and lesson cues. The model runs offline. See the [hand model credits and changes](licenses/art.md#overhead-hands).

The [piano recordings and comparison clip](licenses/piano.md) feature Alexander Holm’s Salamander Grand Piano v3, distributed by Jan Forst, and Greg Sullivan’s Wurlitzer, mapped by kinwie (CC BY 3.0). The Steinway is from Versilian Studios and the Kawai is from Gonzalo and Roberto at FreePats (CC0). Tom Guder released the Fuchs & Möhr felt upright into the public domain. The applause is adapted from Amada44's CC0 concert recording. Bravura, Fraunces and DM Sans are used under the SIL Open Font License.

See [sound attribution and changes](licenses/piano.md), [artwork notes](licenses/art.md) and the [third-party notice inventory](licenses/README.md). The original application code has no open-source license assigned. Third-party components retain their own licenses.
