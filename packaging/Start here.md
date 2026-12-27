# Felt & Forte

**0.4.0-beta.1 · Windows x64 · Created by Aaron Stovall**

Extract the entire ZIP into a folder, then open **Felt-and-Forte.exe**. This is a portable, unsigned build. The application needs WebView2 and runs offline. It saves player progress in your Windows profile. Keep the included [third-party notices](licenses/README.md) with the application.

[Illustrated guide](https://github.com/gh0stinthemirr0r/felt-and-forte#readme) · [Beta releases](https://github.com/gh0stinthemirr0r/felt-and-forte/releases) · [Report a problem](https://github.com/gh0stinthemirr0r/felt-and-forte/issues)

## Match your keyboard

Choose **Play as a guest** for a temporary session or enter a name to save your place. You can skip setup to play the virtual piano.

1. Plug in your keyboard at any time. Look for **MIDI in** at the top. With several inputs, select yours in **Sound & MIDI**. Set transpose and octave shift to zero. Choose **Meet your piano** on Home.
2. Use **Play the ends**. Play and release the far-left key, then the far-right key. **Start over** lets you repeat the check.
3. Check the total and both note names, then choose **Save keyboard**. A 61-key instrument might run from C2 to C7 or G1 to G6. The studio remembers the range by input name and tries to reconnect a single known input when you sign in. Guest changes are temporary.

Without MIDI, select a size and check **Lowest note** and **Highest note**. A connected keyboard also offers **Choose manually**. Presets range from 25 to 97 keys. **Custom** supports any two ascending pitches from MIDI 0 to 127. Middle C is C4, MIDI 60. Tap the key count beside the piano to change the range. An acoustic piano needs a MIDI connection to send notes to the app.

## Try the overhead hands

Open **Free play** and choose **Hand guide**. Select Amara, Julian or Sofia. Hold a bass note while playing a few notes with your right hand. **Magnify passage** gives you a closer view of the same fingering. Turn on **Hammers** to see the action above the keys.

The guide uses [OpenPiano](licenses/art.md#overhead-hands) to animate the hands offline. MIDI reports the keys and how hard you struck them. The guide estimates the fingering and uses written suggestions in lessons. If a chord exceeds the hands’ reach, the keyboard still highlights every played note. **Keys only** keeps the feedback visible without 3D graphics. If the graphics driver resets, choose **Retry hands** to reload your guide.

## Play your first melody

1. Choose **Start lesson** and select **Hear it**. The first two bars are C D E, then D E C.
2. On a keyboard that includes middle C, play **A S D** and **S D A** on your computer. Give the last note in each group two beats. **Wait for me** advances on release. **Keep time** adds a count-in.
3. Follow the rose gold target. A correct pitch turns emerald. A different pitch turns coral. With hints on, the cue shows how many keys to move and in which direction. Count black keys too.
4. Try **Hand guide** to change the example hands or hide them. **Toggle hints** controls the fingering and note labels. Open **Recent Lessons** to revisit a take, retry a few bars or compare attempts.

**Full screen** gives you more room. **Magnify passage** adds a playable close-up below the full instrument. Drag the divider below the score to resize it. Double-click to reset.

If a passage goes beyond your keys, watch for octave instructions above the bars. Follow the displayed note names and guide. To keep the original register, choose **Original on virtual 88**. When a bar cannot fit at any octave, choose **Change range** or **Use virtual 88 for this take**. The virtual piano leaves your saved range intact.

## Explore the house grand

Choose **Free play**. Hold **A D G** together for a C major chord. Turn on **Hammers** to see the action. Hold **Space** and release the keys to let the chord ring. Blue marks show notes held by the pedal. Use the on-screen keyboard, your computer or a MIDI input.

Choose **Hide shortcuts** below the piano to clear the computer-key letters. Typing still plays notes. **Show shortcuts** restores the letters. This preference is also in **Studio settings** and is saved for each player.

Open **Sound & MIDI** and try **House grand** (Yamaha C5), **Concert grand** (Steinway Model B), **Felt piano** (Fuchs & Möhr), **Studio upright** (Kawai) or **Electric piano** (Wurlitzer EP203W). Use **Test C** to compare the same note. All five are separate instruments recorded at multiple dynamics. Their samples are included for offline use.

Try repeated notes while adjusting **Hammer noise**. Hold a note to hear **Sustain resonance** add a quiet lower octave. The defaults are 24% and 20%. Move either slider all the way left to switch it off.

**Connect automatically** is on by default. The studio watches for keyboards while you play and reconnects when you plug yours back in. It remembers your input choice when several devices are connected. Use **Disconnect input** for a temporary break or turn off **Connect automatically** for manual selection. **Scan again** is available if the driver takes a while to start. Guest changes last for the session.

## Try a recital

Find **Paper lanterns** in **On Demand**. Play **A D G F**, then **D S D A**. Give F and the last A three beats each. **Grand gala** starts a new performance. Release the last note and the pedal before the audience responds.

## About this beta

The course offers 48 plans and 19 interactive scores. A hand guide illustrates suggested or estimated fingering. The app cannot see your hands or judge your technique. The beta saves progress and counts, without recording audio or video. People using the same Windows account can open any saved player. The database and recovery copy are stored in `%LOCALAPPDATA%\studio.feltandforte.piano`.

See [the five recorded instruments](licenses/piano.md) and [sound credits](licenses/audio/credits.txt) for sources, changes and license details.
