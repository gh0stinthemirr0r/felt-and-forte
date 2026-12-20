// Text from docs/Course/Lesson-Plans.md. Stage numbers begin at one.
// The Explore paragraph is the optional variation for each activity.
export const stages: string[] = [
  "First keys",
  "Two hands",
  "Moving shapes",
  "Independence",
  "Artistry",
  "Concert studies",
]

type Activity = {
  id: string
  title: string
  stage: number
  kind: "Warmup" | "Lesson" | "Recital"
  minutes: number
  goal: string
  variation: string
}

type CatalogEntry = Activity & { play: string; check: string }

export const catalog: CatalogEntry[] = [
  {
    id: "1W", title: "A quiet start", stage: 1, kind: "Warmup", minutes: 2,
    goal: "Find middle C and release each note gently.",
    play: "Near the center, find a group of two black keys. Put your right thumb on the white key just left of the pair. Play C D E D with thumb, index, middle, index.",
    check: "Start on middle C without a lit key and play all four notes in order.",
    variation: "Play the four notes softly twice. Let each key rise with your finger. See if the second D can sound as gentle as the first.",
  },
  {
    id: "11", title: "Three little lights", stage: 1, kind: "Lesson", minutes: 5,
    goal: "Connect three keys with their places on the staff.",
    play: "Middle C sits on a short line below the treble staff. D is in the gap and E on the bottom line. Play C D E with right fingers 1 2 3, then D E C with 2 3 1.",
    check: "Play both bars in order with the guide waiting as needed. Finish on your thumb.",
    variation: "Hold E at the end of bar one and C at the end of bar two for two beats each. Try it with a duet partner playing a low C on each first beat.",
  },
  {
    id: "12", title: "A longer sound", stage: 1, kind: "Lesson", minutes: 5,
    goal: "Hear the difference between one and two beats.",
    play: "Count four beats. With the right hand, hold middle C for two, then play D and E for one each. In the next bar, play E and D for one each and C for two.",
    check: "D enters on beat three in the first bar. The final C lasts through beat four.",
    variation: "Tap each beat with your free hand. Follow the hollow half notes and filled quarter notes. Silence the piano demo and hear the rhythm in your head.",
  },
  {
    id: "13", title: "Skip a stone", stage: 1, kind: "Lesson", minutes: 5,
    goal: "Read a step and a skip before sounding them.",
    play: "On the treble staff, middle C to E skips a space. Look at C E D C, sing its shape, then play one note per beat with right fingers 1 3 2 1.",
    check: "Name the first move and land on the right second note on a fresh line.",
    variation: "Study a new four-note line using C, D and E for ten seconds. Hide the names, predict the first move and play it once before hearing a demo.",
  },
  {
    id: "14", title: "Five white keys", stage: 1, kind: "Lesson", minutes: 6,
    goal: "Locate F and G without watching the keyboard.",
    play: "F sits just left of three black keys. With your right thumb on middle C, play C D E F, one beat each, then G for four beats. Let the hand travel easily.",
    check: "Find both F and G from the staff without a lit key. Use a smaller reach if needed.",
    variation: "Look at the page. F sits in the first space inside the treble staff and G on the next line up. Answer a few single-note prompts at your own pace.",
  },
  {
    id: "15", title: "A pocket of quiet", stage: 1, kind: "Lesson", minutes: 5,
    goal: "Keep counting through silence and rejoin on time.",
    play: "Count to four. Play middle C with your right thumb on one, rest on two, play E on three and rest on four. Next, hold G for all four beats of a bar.",
    check: "The rests stay silent and G arrives on the next downbeat even after a missed E.",
    variation: "Repeat with a partner tapping the pulse. On the next pass, leave out E on purpose. Let the count carry you to G without restarting.",
  },
  {
    id: "16", title: "One, two, three", stage: 1, kind: "Lesson", minutes: 6,
    goal: "Feel a waltz pulse and sustain a dotted half note.",
    play: "Count ONE two three in 3/4. With your right hand, play middle C, E and G for one beat each. Hold F for the next three beats. The dot adds one beat here.",
    check: "Keep a three-beat sway and give the final note its full three counts.",
    variation: "Let the first beat sound a little fuller. Hide the final bar and play the long F from memory. Make up another ending using E instead.",
  },
  {
    id: "1R", title: "Paper lanterns", stage: 1, kind: "Recital", minutes: 8,
    goal: "Play a four-bar waltz through to its final release.",
    play: "Play four bars in 3/4 with your right thumb on middle C. Play C E G, then hold F for three beats. Play E D E, then hold C for three. The moving notes get one beat each.",
    check: "Count through both long notes and reach the last C without starting over.",
    variation: "Learn the last two bars first. Add the opening and play the whole waltz in a private salon. Keep an optional first take for your Musical Legacy.",
  },
  {
    id: "2W", title: "Echo room", stage: 2, kind: "Warmup", minutes: 3,
    goal: "Answer a right-hand phrase with the left.",
    play: "Play middle C, D, E, D with the right hand, one beat each. Find the next C to the left. Echo the same pattern there with left fingers 5 4 3 4.",
    check: "Both hands produce the same four-note shape, one octave apart.",
    variation: "Imagine the lower echo before sounding it. Repeat with the left hand leading and the right hand answering a little more softly.",
  },
  {
    id: "21", title: "The lower C", stage: 2, kind: "Lesson", minutes: 5,
    goal: "Anchor the left hand on C in the bass staff.",
    play: "Find C one octave below middle C. It sits in the second space from the bottom of the bass staff. Play C D E D with left fingers 5 4 3 4 on four steady beats.",
    check: "Find the lower C from its written position and return to it after climbing to E.",
    variation: "Read back down from E to C. Then hide the keyboard guide and start from the C on the page. Keep the pulse quiet enough to hear every note.",
  },
  {
    id: "22", title: "Between the dots", stage: 2, kind: "Lesson", minutes: 6,
    goal: "Use bass F to find nearby notes by ear and sight.",
    play: "The two bass-clef dots surround the F line. Put your left index on F below middle C and your thumb on G. Play F G F E with fingers 2 1 2 3, one beat each.",
    check: "Locate F from the dots and hear whether the next note goes up or down.",
    variation: "Listen to a hidden three-note answer starting on F. Place it on the staff using E, F and G. Play your answer before revealing the original.",
  },
  {
    id: "23", title: "Across the page", stage: 2, kind: "Lesson", minutes: 6,
    goal: "Follow one pulse across both staves.",
    play: "Read the two joined staves together. Play lower C D E D with the left hand, then middle C E D C with the right. Use four quarter notes in each bar.",
    check: "The new hand enters on beat one without adding a beat between bars.",
    variation: "A partner can play the first bar while you answer. Swap roles, then play both bars alone, looking at the next staff before your hand changes.",
  },
  {
    id: "24", title: "Two bells", stage: 2, kind: "Lesson", minutes: 6,
    goal: "Read vertically aligned notes as one sound.",
    play: "Put your right thumb on middle C and left little finger on C one octave lower. Sound both Cs on beat one, release on two, then sound both Ds on three and release on four.",
    check: "Both pairs start together. On the last pass, you can hear the upper voice clearly.",
    variation: "Listen for a single attack. Play the pairs in reverse order. On the next pass, let the upper note ring out a little more than the lower one.",
  },
  {
    id: "25", title: "Small running feet", stage: 2, kind: "Lesson", minutes: 7,
    goal: "Fit two even eighth notes inside one beat.",
    play: "Start your right thumb on middle C. Play C D E F as you count “one and two and.” Play G for all of beat three, then E for all of beat four.",
    check: "The right hand fits four notes across the first two beats and lands on G on three.",
    variation: "Tap the four main beats with your left hand. Replace the taps with repeated low Cs when ready. Slow down until the left hand can stay even.",
  },
  {
    id: "26", title: "Opening doors", stage: 2, kind: "Lesson", minutes: 6,
    goal: "Move the hands apart and back in contrary motion.",
    play: "Put the left thumb on G below middle C and the right thumb on middle C. Play G F E F with the left while the right plays C D E D. Return to G and C together.",
    check: "Both hands reverse direction together and return to the starting pair.",
    variation: "Use fingers 1 2 3 2 1 in each hand. Play one pair per beat. Watch the written lines spread and return, then play from the page with key lights off.",
  },
  {
    id: "2R", title: "The clockmaker", stage: 2, kind: "Recital", minutes: 9,
    goal: "Keep a two-hand miniature moving through a slip.",
    play: "In 4/4, play C one octave below middle C with the left on beats one and three of each bar. Start the right on middle C. Play C D E G, then G E D C, one note per beat.",
    check: "Play two rounds with the bass on one and three. Finish both rounds without a restart.",
    variation: "Repeat both bars with a softer bass. Pick the start of bar two as a place to rejoin after a slip. Offer a family performance or a private take.",
  },
  {
    id: "3W", title: "The quiet crossing", stage: 3, kind: "Warmup", minutes: 3,
    goal: "Move the right thumb from C to F smoothly.",
    play: "Play C D E F with the right hand, using fingers 1 2 3 1. The thumb is 1. Let the hand travel right as the thumb moves under. Give each note a beat.",
    check: "Play up and back twice, keeping the E to F gap as even as C to D.",
    variation: "Watch Ghost Hands slowly, then hide the guide. Play F E D C with 1 3 2 1. Listen for a bump or pause at the crossing.",
  },
  {
    id: "31", title: "Beyond five keys", stage: 3, kind: "Lesson", minutes: 6,
    goal: "Read a full octave of C major with the right hand.",
    play: "Start on middle C. Play C D E F G A B C in quarter notes with right fingers 1 2 3 1 2 3 4 5. Count four beats in each bar.",
    check: "Complete both directions without a gap at the thumb change or a repeated pitch.",
    variation: "Cover the key lights. From the high C, come back down with 5 4 3 2 1 3 2 1. Look at the score as the notes descend.",
  },
  {
    id: "32", title: "The other way", stage: 3, kind: "Lesson", minutes: 6,
    goal: "Find the left hand’s crossing point in C major.",
    play: "Start one octave below middle C. Play C D E F G A B C with left fingers 5 4 3 2 1 3 2 1. Let finger 3 pass over the thumb to A.",
    check: "Land on middle C twice, once from low C and once from G, in an even pulse.",
    variation: "Descend with 1 2 3 1 2 3 4 5. Then hide the bass staff and begin again on G, using the thumb. Finish G A B C from memory.",
  },
  {
    id: "33", title: "One bright sharp", stage: 3, kind: "Lesson", minutes: 7,
    goal: "Read the G major key signature and hear its pull.",
    play: "Find the sharp on the top line of the treble staff. Play G A B C D E F sharp G with right fingers 1 2 3 1 2 3 4 5, one note per beat.",
    check: "Read a fresh line in G major and play each unmarked F as F sharp.",
    variation: "Stop on F sharp. Imagine the next sound before playing G. Try F natural then G and describe how the last step changes.",
  },
  {
    id: "34", title: "Three at once", stage: 3, kind: "Lesson", minutes: 6,
    goal: "Recognize a major triad as one shape.",
    play: "Find middle C and the two line notes just above it. Play C E G together with right fingers 1 3 5. Hold for two beats, then release for two.",
    check: "Identify C major and G major out of order. Sound all three notes of each chord together.",
    variation: "Move the same shape to G B D. Listen to each chord as you play its notes separately, then put the notes back together.",
  },
  {
    id: "35", title: "A chord unfolds", stage: 3, kind: "Lesson", minutes: 8,
    goal: "Turn a chord into a three-beat accompaniment.",
    play: "Count 1 2 3. Play low C E G in the left hand with 5 3 1. Answer with middle C E G in the right hand with 1 3 5. Give each note one beat.",
    check: "Keep three left-hand beats moving under each sustained right-hand note for two bars.",
    variation: "Loop the left hand alone. On beat one, add a higher E with the right hand and hold it through beat three. Change E to G in the next bar.",
  },
  {
    id: "36", title: "Long and short", stage: 3, kind: "Lesson", minutes: 7,
    goal: "Count a dotted quarter followed by an eighth.",
    play: "Count 1 and 2 and 3 and 4 and. Play right-hand C on 1, D on the and after 2, E on 3 and D on the and after 4. Hold each note until the next.",
    check: "Place both short notes on the offbeats twice in a row without speeding up.",
    variation: "Tap the rhythm with one finger. Hide the score and write the long and short values from memory. Swap the pitches but keep the rhythm.",
  },
  {
    id: "3R", title: "Turn of the tide", stage: 3, kind: "Recital", minutes: 10,
    goal: "Shape a G major waltz across both hands.",
    play: "In 3/4, play right-hand B A G, then A F sharp G. Play one note per beat. Add a low G in the left hand on the first beat of each bar and hold for three.",
    check: "Play the two-bar theme twice with clear first beats and a softer return.",
    variation: "Learn the last bar first. Add the opening and repeat both bars with a virtual cello. Make the second pass softer and let the last G linger.",
  },
  {
    id: "4W", title: "Quiet pendulum", stage: 4, kind: "Warmup", minutes: 5,
    goal: "Keep an F major pattern steady under a melody.",
    play: "Play low F C A C in the left hand, using the C above A. Count four steady beats. Repeat under a right-hand B flat on beats 1–2 and A on 3–4.",
    check: "Play two cycles with a steady bass and a clear B flat moving down to A.",
    variation: "Find the flat on the B line. Mute the melody on replay and listen to the bass pattern. Add the melody back at a gentler volume.",
  },
  {
    id: "41", title: "Changing the floor", stage: 4, kind: "Lesson", minutes: 7,
    goal: "Recognize a triad in three different positions.",
    play: "Play C E G together in the right hand. Move the lowest note up an octave to get E G C. Do it again for G C E. Hold each shape for two beats.",
    check: "Identify root position, first inversion and second inversion when shown in random order.",
    variation: "Name the lowest note of each shape. Listen for the sound of C major in all three. Reverse the order while the bass holds a low C.",
  },
  {
    id: "42", title: "A turning wheel", stage: 4, kind: "Lesson", minutes: 8,
    goal: "Play an Alberti bass beneath a longer line.",
    play: "Play low C G E G with the left hand in eighth notes, twice per 4/4 bar. Use 5 1 3 1. In the right hand, add a half-note E followed by a half-note G.",
    check: "Complete two bars with eight steady bass notes in each and no pause on beat three.",
    variation: "Sing the top line while playing only the bass. Put the hands back together. Let the eighth notes stay soft when the melody changes.",
  },
  {
    id: "43", title: "In between", stage: 4, kind: "Lesson", minutes: 8,
    goal: "Carry a syncopated note across a strong beat.",
    play: "In 4/4, tap low C on every beat with the left hand. Play right-hand G on the and after 1, tie it across beat 2 and release on 3. Repeat in the next bar.",
    check: "Hear the left hand strike on 2 and 4 while the right holds without striking again.",
    variation: "Add a second G on the and after 3 and hold it through beat 4. Trade G for a short improvised answer while the bass keeps time.",
  },
  {
    id: "44", title: "Coming home in D", stage: 4, kind: "Lesson", minutes: 8,
    goal: "Hear tension resolve in a D major cadence.",
    play: "Find F sharp and C sharp. Play right-hand D F sharp A, then C sharp E A, then D F sharp A as chords. Hold each for two beats over left-hand D, A, D.",
    check: "Play the D–A–D progression from memory and name the two sharps in the key.",
    variation: "Pause on the second chord. Sing C sharp rising to D before playing the ending. Repeat with a softer final chord and listen for the release.",
  },
  {
    id: "45", title: "The singing edge", stage: 4, kind: "Lesson", minutes: 8,
    goal: "Bring out a melody inside a chord.",
    play: "Play right-hand C E G together, then C F A, then C E G. Give each chord two beats. Sing the top notes G A G and play again with the lower notes quieter.",
    check: "On playback, trace G A G clearly above the lower notes in both interpretations.",
    variation: "Record two takes, one tender and one triumphant. Keep the same notes. Change the balance and the shape of the phrase, then compare by ear.",
  },
  {
    id: "46", title: "Four in a beat", stage: 4, kind: "Lesson", minutes: 7,
    goal: "Read sixteenths as a group within one beat.",
    play: "Say 1 e and a. Play right-hand D E F sharp G evenly on those four syllables. Hold A for beat 2. Repeat on beats 3 and 4. Keep a slow click.",
    check: "Fit four equal notes inside a beat and rejoin on beat 3 without restarting.",
    variation: "Tap the pulse with your left hand. Drop one group on purpose, keep counting and rejoin on the next group of four.",
  },
  {
    id: "4R", title: "Night train", stage: 4, kind: "Recital", minutes: 12,
    goal: "Keep a D major groove alive through an offbeat.",
    play: "In 4/4 play low D A D A in left-hand quarters. Add right-hand F sharp on 1, E on the and after 2 and D on 4. Hold each until the next attack.",
    check: "Perform four bars without a restart and bring back the original offbeat in bar four.",
    variation: "Repeat the bar four times. Let a bass and drums join on the second pass. On the third, improvise a reply with the same rhythm. Return to the theme.",
  },
  {
    id: "5W", title: "Two circles", stage: 5, kind: "Warmup", minutes: 4,
    goal: "Balance broken chords in B-flat major.",
    play: "Play Bb3 D4 F4 D4 in the right hand, one note per beat. Answer an octave lower with the left. Repeat the exchange on Eb4 G4 Bb4 G4.",
    check: "Across four bars, the answering hand enters on time and sounds softer each time.",
    variation: "Swap which hand leads. Keep the reply softer. On a third pass, let the two lines move together an octave apart.",
  },
  {
    id: "51", title: "Every shade", stage: 5, kind: "Lesson", minutes: 6,
    goal: "Read a chromatic turn and its cancellation.",
    play: "In 4/4, play F4 F#4 G4 F4 as even right-hand eighths. Hold E4 for beats 3 and 4. Mark the natural sign before the final F.",
    check: "The last F returns to the white key. The new turn keeps the same rhythm.",
    variation: "Hide the key lights. Sing the turn, then play it in a fresh bar with C, C#, D, C-natural and B below.",
  },
  {
    id: "52", title: "A far shore", stage: 5, kind: "Lesson", minutes: 6,
    goal: "Land broken octaves without holding a stretch.",
    play: "In 4/4, play C4 C5 D4 D5 E4 E5 D4 D5 in right-hand eighths. Release before moving. Start with fifths if the octave jumps feel too large.",
    check: "Play two passes with no extra pause before the upper notes. Stop if the reach hurts.",
    variation: "Learn the final pair first. Add one pair at a time from the end, then let the left hand play the line an octave lower.",
  },
  {
    id: "53", title: "Split horizon", stage: 5, kind: "Lesson", minutes: 8,
    goal: "Move in contrary motion in A harmonic minor.",
    play: "Start at A4 in the right hand and A3 in the left. Play one octave outward in eighths, then return. Use G# both ways. Rehearse each hand alone first.",
    check: "Both hands arrive together at the outer As and return without replacing G# with G.",
    variation: "Pause where each hand crosses F to G# or G# to F. Sing that interval, then play through it without a pause.",
  },
  {
    id: "54", title: "The hidden line", stage: 5, kind: "Lesson", minutes: 7,
    goal: "Project a melody through a broken chord.",
    play: "Play four groups of right-hand eighths. Begin each group with C4 E4 G4. End the successive groups with C5, B4, A4 and G4. Sing those last notes.",
    check: "A listener can sing the descending line back and the lower notes stay in time.",
    variation: "Play just the four melody notes in time, leaving the other slots silent. Restore the lower notes softly. Compare the two takes.",
  },
  {
    id: "55", title: "Parallel ribbons", stage: 5, kind: "Lesson", minutes: 6,
    goal: "Regroup double thirds without gripping.",
    play: "Play these right-hand pairs together, one pair per beat. C4/E4, D4/F4, E4/G4, F4/A4. Try fingers 1/3, 2/4, 3/5, then lift and reset to 1/3.",
    check: "Each pair sounds as one attack, and the reset before the last pair stays on the beat.",
    variation: "Play the upper line alone. Restore the lower voice softly. Use a slow replay to listen for notes that split apart.",
  },
  {
    id: "56", title: "Clear water", stage: 5, kind: "Lesson", minutes: 6,
    goal: "Hear when one harmony clears for the next.",
    play: "Hold C4 E4 G4 together with the right hand for four beats. Add sustain. Play F4 A4 C5, then lift and retake the pedal while holding the new chord.",
    check: "Identify which take leaves C4 ringing under the new harmony.",
    variation: "Compare the change with and without pedal. On a continuous pedal, test two depths. Without a pedal, compare two recorded examples by ear.",
  },
  {
    id: "5R", title: "Blue hour", stage: 5, kind: "Recital", minutes: 12,
    goal: "Shape a nocturne in A minor.",
    play: "In 3/4, play A4 C5 B4, then G#4 B4 A4 in right-hand quarters. Under them play A2 E3 A3, then E3 B3 A2 in left-hand quarters. Keep the bass quiet.",
    check: "Keep the melody audible above the bass. Name one timing or touch choice that changed the mood.",
    variation: "Extend the motif with your own two-bar reply. Record a wistful take and a hopeful one. Leave space after the final A.",
  },
  {
    id: "6W", title: "Mirror study", stage: 6, kind: "Warmup", minutes: 8,
    goal: "Feel three against two on a shared pulse.",
    play: "Count six equal pulses. Tap F#4 with the right hand on 1, 3 and 5. Tap F#3 with the left on 1 and 4. Both hands meet on the next 1.",
    check: "Play four steady cycles without the grid, then four with the hand rhythms reversed.",
    variation: "Remove the spoken count, leaving only a click at the start of each cycle. Repeat with the two rhythms exchanged.",
  },
  {
    id: "61", title: "Silver thread", stage: 6, kind: "Lesson", minutes: 5,
    goal: "Change fingers on a repeated note.",
    play: "Play four right-hand sixteenths on E4 with fingers 3, 2, 1, 2. Rest one beat. Repeat slowly, letting the key rise enough to sound again.",
    check: "Four separate sounds come through in each group, with a full beat of silence after it.",
    variation: "Move the group to F#4 and back. Compare two takes at the same tempo, listening for an unintended accent on the thumb.",
  },
  {
    id: "62", title: "Sixths in flight", stage: 6, kind: "Lesson", minutes: 7,
    goal: "Move a pair of voices through A major.",
    play: "In 3/4, play C#4/A4, D4/B4 and E4/C#5 in the right hand, one pair per beat. Return in reverse. Release each pair before moving to the next.",
    check: "The upper line sings through both bars. Both notes of each pair arrive together.",
    variation: "Sing the lower voice and play the upper one. Restore both notes only if comfortable. Otherwise give the lower line to the left hand.",
  },
  {
    id: "63", title: "Two octaves of air", stage: 6, kind: "Lesson", minutes: 8,
    goal: "Connect two octaves of A major arpeggios.",
    play: "Play A3 C#4 E4 A4 C#5 E5 as six right-hand eighths in 3/4. Land on A5 at the next downbeat. Try 1 2 3, 1 2 3, 5 at a slow tempo.",
    check: "Each return of the thumb fits the pulse. The high A lands with the click.",
    variation: "Practice E4 to A4 alone. Restore the pattern, then descend. Compare your hand travel with a slow demonstration from above.",
  },
  {
    id: "64", title: "Three against two", stage: 6, kind: "Lesson", minutes: 9,
    goal: "Carry a cross-rhythm through a phrase.",
    play: "In 3/4, play one right-hand triplet per beat, E4 F#4 G4. Against each triplet play C3 G3 as two even left-hand eighths. Repeat for two bars.",
    check: "Each beat starts together and both parts keep their spacing through the changed ending.",
    variation: "On a six-part grid the right hand plays 1, 3, 5 and the left plays 1, 4. Hide the grid. Replace the last triplet with G4 F#4 E4.",
  },
  {
    id: "65", title: "A voice follows", stage: 6, kind: "Lesson", minutes: 10,
    goal: "Hear two overlapping entries in E major.",
    play: "In 4/4, play E4 F#4 G#4 B4, then A4 G#4 F#4 E4 as right-hand quarters. One bar later, enter with the same tune an octave lower in the left hand.",
    check: "The second entry is clear while the first voice finishes. Neither line drops a beat.",
    variation: "When the left hand enters, let it lead. Rehearse against a virtual viola, then play both lines. Assign a different instrument to each voice.",
  },
  {
    id: "66", title: "Written in sparks", stage: 6, kind: "Lesson", minutes: 8,
    goal: "Land a measured cadenza after a disruption.",
    play: "In 4/4, play right-hand sixteenths A4 B4 C#5 E5, then F#5 E5 C#5 B4. Hold A4 for beats 3 and 4 with a low A in the left hand.",
    check: "The two As arrive on beat 3 after either opening. The ensemble can enter on the next bar.",
    variation: "Mark beat 3 as a recovery point. Silence the first two beats in one pass and enter on the landing. Restore the run with an orchestral cue.",
  },
  {
    id: "6R", title: "The last chandelier", stage: 6, kind: "Recital", minutes: 16,
    goal: "Build a concert étude from an A major motif.",
    play: "In 4/4, play A4 C#5 E5 F#5 E5 C#5 B4 A4 in right-hand eighths over A2 E3 A3 E3 in left-hand quarters. Repeat with a softer echo.",
    check: "The theme returns clearly after the cadenza. Keep going through slips and cue a shared release.",
    variation: "Add a contrasting reply, the measured cadenza and a return of the theme. Rehearse the ending first. Perform once without stopping for a panel.",
  },
]

// These are the written Play phrases. Explore and the listening checks may ask
// for a second pass, memory work or an extra part beyond the displayed score.
// A quarter is one beat. MIDI 0 is a timed rest and never a keyboard target.
// Use 60 as the initial practice tempo unless playing the 68 BPM waltz.
type Note = { midi: number; beats: number; finger?: number }

type Score = {
  cue: string
  bpm: number
  meter: 3 | 4
  bars: Note[][]
  adaptation?: string
}

export type Lesson = Activity & Score

function note(midi: number, beats: number, finger?: number): Note {
  return finger === undefined ? { midi, beats } : { midi, beats, finger }
}

const scores: Partial<Record<string, Score>> = {
  "1W": {
    cue: "Find the pair of black keys near the center. Start with your right thumb just to their left.",
    adaptation: "The warmup uses one steady beat per note. Try it twice, gently.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(62, 1, 2), note(64, 1, 3), note(62, 1, 2)],
    ],
  },
  "11": {
    cue: "Start on middle C with your right thumb. Give the first E and the last C two beats each.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(62, 1, 2), note(64, 2, 3)],
      [note(62, 1, 2), note(64, 1, 3), note(60, 2, 1)],
    ],
  },
  "12": {
    cue: "Hold middle C for two beats. Play D on three, E on four, then play E again on one.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 2, 1), note(62, 1, 2), note(64, 1, 3)],
      [note(64, 1, 3), note(62, 1, 2), note(60, 2, 1)],
    ],
  },
  "13": {
    cue: "Sing the shape first. Skip from middle C to E, then step down to D and C.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(64, 1, 3), note(62, 1, 2), note(60, 1, 1)],
    ],
  },
  "14": {
    cue: "Start on middle C. Find F just left of the three black keys, then let G ring for four beats.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(62, 1, 2), note(64, 1, 3), note(65, 1, 4)],
      [note(67, 4, 5)],
    ],
  },
  "15": {
    cue: "Play C on one and E on three. Stay silent on two and four. Land on G on the next one.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(0, 1), note(64, 1, 3), note(0, 1)],
      [note(67, 4, 5)],
    ],
  },
  "16": {
    cue: "Count ONE two three. Start on middle C. Give the long F the whole next bar.",
    bpm: 68, meter: 3,
    bars: [
      [note(60, 1, 1), note(64, 1, 3), note(67, 1, 5)],
      [note(65, 3, 4)],
    ],
  },
  // docs/Continuity.md fixes both the tempo and the exact fingering here.
  "1R": {
    cue: "Count three beats in each bar. Let F and the final C ring through all three.",
    bpm: 68, meter: 3,
    bars: [
      [note(60, 1, 1), note(64, 1, 3), note(67, 1, 5)],
      [note(65, 3, 4)],
      [note(64, 1, 3), note(62, 1, 2), note(64, 1, 3)],
      [note(60, 3, 1)],
    ],
  },
  "2W": {
    cue: "Begin on middle C. Echo the phrase one octave lower with your left little finger on C.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(62, 1, 2), note(64, 1, 3), note(62, 1, 2)],
      [note(48, 1, 5), note(50, 1, 4), note(52, 1, 3), note(50, 1, 4)],
    ],
  },
  "21": {
    cue: "Find the second space up on the bass staff. Play that C with your left little finger.",
    bpm: 60, meter: 4,
    bars: [
      [note(48, 1, 5), note(50, 1, 4), note(52, 1, 3), note(50, 1, 4)],
    ],
  },
  "22": {
    cue: "Find F between the two bass-clef dots. Play it with your left index finger, then G with your thumb.",
    bpm: 60, meter: 4,
    bars: [
      [note(53, 1, 2), note(55, 1, 1), note(53, 1, 2), note(52, 1, 3)],
    ],
  },
  "23": {
    cue: "Play the first bar with your left hand. Bring in the right thumb on middle C as the next bar begins.",
    adaptation: "The two staves are shown in sequence. Switch from bass to treble without adding a beat.",
    bpm: 60, meter: 4,
    bars: [
      [note(48, 1, 5), note(50, 1, 4), note(52, 1, 3), note(50, 1, 4)],
      [note(60, 1, 1), note(64, 1, 3), note(62, 1, 2), note(60, 1, 1)],
    ],
  },
  "25": {
    cue: "Count one and two and as you climb from C to F. Land on G on beat three, then E on four.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 0.5, 1), note(62, 0.5, 2), note(64, 0.5, 3), note(65, 0.5, 4), note(67, 1, 5), note(64, 1, 3)],
    ],
  },
  "3W": {
    cue: "Move your right thumb under to F. Listen for an even pulse between E and F.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(62, 1, 2), note(64, 1, 3), note(65, 1, 1)],
    ],
  },
  "31": {
    cue: "Start on middle C. Bring your right thumb under to F and continue up to the next C.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1, 1), note(62, 1, 2), note(64, 1, 3), note(65, 1, 1)],
      [note(67, 1, 2), note(69, 1, 3), note(71, 1, 4), note(72, 1, 5)],
    ],
  },
  "35": {
    cue: "Count three. Play C E G with your left hand and answer one octave higher with your right.",
    adaptation: "Practice the two hands in turn here. Try the sustained melody over the left hand separately.",
    bpm: 60, meter: 3,
    bars: [
      [note(48, 1, 5), note(52, 1, 3), note(55, 1, 1)],
      [note(60, 1, 1), note(64, 1, 3), note(67, 1, 5)],
    ],
  },
  "36": {
    cue: "Count one and two and three and four and. Play each short D on the and after two or four.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 1.5, 1), note(62, 0.5, 2), note(64, 1.5, 3), note(62, 0.5, 2)],
    ],
  },
  "52": {
    cue: "Release before each jump. Start with fifths away from the score if octaves feel too far.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 0.5), note(72, 0.5), note(62, 0.5), note(74, 0.5),
       note(64, 0.5), note(76, 0.5), note(62, 0.5), note(74, 0.5)],
    ],
  },
  "54": {
    cue: "Sing C B A G. Bring out that falling line on the last note of each group of four.",
    bpm: 60, meter: 4,
    bars: [
      [note(60, 0.5), note(64, 0.5), note(67, 0.5), note(72, 0.5),
       note(60, 0.5), note(64, 0.5), note(67, 0.5), note(71, 0.5)],
      [note(60, 0.5), note(64, 0.5), note(67, 0.5), note(69, 0.5),
       note(60, 0.5), note(64, 0.5), note(67, 0.5), note(67, 0.5)],
    ],
  },
}

export const lessons: Lesson[] = catalog.flatMap(({ id, title, stage, kind, minutes, goal, variation }) => {
  const score = scores[id]
  return score ? [{ id, title, stage, kind, minutes, goal, variation, ...score }] : []
})

// Each studio prompt links to an example course activity by ID. Its task
// comes from the On demand column of docs/Course/Studio-Index.csv.
type StudioEntry = {
  id: string
  studio: string
  title: string
  activity: string
  task: string
  view: string
}

export const studios: StudioEntry[] = [
  {
    id: "OD01.1", studio: "Reading & memory", title: "Musical reflexes", activity: "11", view: "L04",
    task: "Draw five random pitches, intervals or chords. Play each once at your own pace.",
  },
  {
    id: "OD01.2", studio: "Reading & memory", title: "Reading without lights", activity: "13", view: "L03",
    task: "Hide the keyboard guide. Keep eyes on the score for a short, familiar position.",
  },
  {
    id: "OD01.3", studio: "Reading & memory", title: "Fresh sight-reading", activity: "23", view: "L03",
    task: "Choose range, meter and hands. Request new bars for each first attempt.",
  },
  {
    id: "OD01.4", studio: "Reading & memory", title: "Memory starts", activity: "36", view: "L12",
    task: "Draw a random starting bar from a memorized piece. Play to the next landmark.",
  },
  {
    id: "OD01.5", studio: "Reading & memory", title: "Recovery practice", activity: "43", view: "L13",
    task: "Mute one beat of accompaniment. Rejoin without stopping or rewinding.",
  },
  {
    id: "OD01.6", studio: "Reading & memory", title: "Ending first", activity: "6R", view: "L12",
    task: "Select an ending, then reveal one earlier bar at a time.",
  },
  {
    id: "OD01.7", studio: "Reading & memory", title: "Look ahead", activity: "66", view: "L13",
    task: "Choose a passage and circle two possible restart points before playing.",
  },
  {
    id: "OD02.1", studio: "Hands & Forte Vision", title: "Ghost Hands", activity: "11", view: "L07",
    task: "Compare the overhead demonstration to your keyboard, with or without a camera.",
  },
  {
    id: "OD02.2", studio: "Hands & Forte Vision", title: "Independence lab", activity: "42", view: "L10",
    task: "Choose two patterns. Mute one side, switch parts, then combine them.",
  },
  {
    id: "OD02.3", studio: "Hands & Forte Vision", title: "Finger tracking", activity: "31", view: "L07",
    task: "Play a short scale slowly. Compare visible attacks to your own chosen fingering.",
  },
  {
    id: "OD02.4", studio: "Hands & Forte Vision", title: "Wrist and hand view", activity: "51", view: "L05",
    task: "Switch between overhead and side views. Mark a movement to show a teacher.",
  },
  {
    id: "OD02.5", studio: "Hands & Forte Vision", title: "Technique replay", activity: "52", view: "L08",
    task: "Loop two bars at half speed beside a teacher demonstration.",
  },
  {
    id: "OD02.6", studio: "Hands & Forte Vision", title: "Movement trails", activity: "63", view: "L08",
    task: "Compare two paths over the same span. A shorter path earns no extra credit.",
  },
  {
    id: "OD02.7", studio: "Hands & Forte Vision", title: "Camera setup", activity: "1W", view: "L06",
    task: "Align the keys and hands. Add a side angle if available. Hide uncertain labels.",
  },
  {
    id: "OD03.1", studio: "Listening & harmony", title: "Audiation", activity: "13", view: "L11",
    task: "Choose a starting note. Hear a reference pitch and sing the written destination.",
  },
  {
    id: "OD03.2", studio: "Listening & harmony", title: "Musical dictation", activity: "25", view: "L11",
    task: "Select melodic or rhythmic dictation. Fill two bars and replay both versions.",
  },
  {
    id: "OD03.3", studio: "Listening & harmony", title: "Circle of fifths", activity: "33", view: "C05",
    task: "Choose two nearby keys. Compare signatures and find the shared chords.",
  },
  {
    id: "OD03.4", studio: "Listening & harmony", title: "Harmonic function", activity: "44", view: "C06",
    task: "Color and label tonic, predominant and dominant in four bars.",
  },
  {
    id: "OD03.5", studio: "Listening & harmony", title: "Progression lab", activity: "34", view: "C06",
    task: "Build I–IV–V–I in C. Compare it to I–IV–V–vi and listen to the ending.",
  },
  {
    id: "OD03.6", studio: "Listening & harmony", title: "Transposition", activity: "33", view: "C05",
    task: "Transpose a familiar phrase by ear first. Reveal the new page to check.",
  },
  {
    id: "OD03.7", studio: "Listening & harmony", title: "Ear versus eye", activity: "23", view: "L11",
    task: "Choose listening or reading and compare the two skill histories separately.",
  },
  {
    id: "OD04.1", studio: "Writing music", title: "Improvisation", activity: "16", view: "C08",
    task: "Set a key and a small range. Improvise over a repeating bass or a drone.",
  },
  {
    id: "OD04.2", studio: "Writing music", title: "Composition assistant", activity: "35", view: "C07",
    task: "Hum or play a motif, edit its notation and choose the next two bars yourself.",
  },
  {
    id: "OD04.3", studio: "Writing music", title: "Personal theme", activity: "1R", view: "C07",
    task: "Revisit any of the six arrangements or write a seventh. See page 7.",
  },
  {
    id: "OD04.4", studio: "Writing music", title: "Arrangement studio", activity: "42", view: "C09",
    task: "Refashion a short classical phrase as a waltz, ballad or jazz lead sheet.",
  },
  {
    id: "OD04.5", studio: "Writing music", title: "Counterpoint", activity: "65", view: "C10",
    task: "Write a four-bar answer. Solo each voice and listen for awkward collisions.",
  },
  {
    id: "OD04.6", studio: "Writing music", title: "Orchestration", activity: "54", view: "C11",
    task: "Assign the same parts to strings and winds. Compare register and balance.",
  },
  {
    id: "OD04.7", studio: "Writing music", title: "Film scoring", activity: "5R", view: "C12",
    task: "Score a silent scene twice, once for suspense and once for relief.",
  },
  {
    id: "OD05.1", studio: "Touch & expression", title: "Dynamics and voicing", activity: "45", view: "L09",
    task: "Pick two voices. Shape a rise and fall while keeping the second voice quiet.",
  },
  {
    id: "OD05.2", studio: "Touch & expression", title: "Articulation", activity: "22", view: "L09",
    task: "Play a phrase legato, then staccato. Listen to the space between attacks.",
  },
  {
    id: "OD05.3", studio: "Touch & expression", title: "Rubato", activity: "5R", view: "L09",
    task: "Record two readings with different timing. Turn off strict tempo grading.",
  },
  {
    id: "OD05.4", studio: "Touch & expression", title: "Breath and silence", activity: "15", view: "L09",
    task: "Mark a breath in a long melody. Compare the phrase with and without it.",
  },
  {
    id: "OD05.5", studio: "Touch & expression", title: "Pedal and resonance", activity: "56", view: "D04",
    task: "Compare dry, sustained and half-pedaled versions where the setup supports it.",
  },
  {
    id: "OD05.6", studio: "Touch & expression", title: "Sympathetic resonance", activity: "56", view: "D04",
    task: "Compare a modeled resonance example with a dry sound. Use a demo if needed.",
  },
  {
    id: "OD05.7", studio: "Touch & expression", title: "Interpretation", activity: "54", view: "L09",
    task: "Try grief, anticipation, nostalgia and triumph. Choose a favorite take by ear.",
  },
  {
    id: "OD06.1", studio: "Ensemble & stage", title: "Concerto mode", activity: "6R", view: "S05",
    task: "Pick a solo part and rehearse the handoffs. Use fixed time or a following partner.",
  },
  {
    id: "OD06.2", studio: "Ensemble & stage", title: "Chamber music", activity: "65", view: "S04",
    task: "Mute one part and take its place. Ask for a pickup cue if needed.",
  },
  {
    id: "OD06.3", studio: "Ensemble & stage", title: "Jazz lounge", activity: "43", view: "S07",
    task: "Choose straight or swing feel and trade four bars with the trio.",
  },
  {
    id: "OD06.4", studio: "Ensemble & stage", title: "Recital hall", activity: "1R", view: "S01",
    task: "Pick a venue and a piece. Hide the audience or invite a full house.",
  },
  {
    id: "OD06.5", studio: "Ensemble & stage", title: "The audition", activity: "66", view: "S08",
    task: "Choose a prepared piece and an unseen excerpt. Review the panel’s prompts later.",
  },
  {
    id: "OD06.6", studio: "Ensemble & stage", title: "Encore", activity: "4R", view: "S10",
    task: "Choose any favorite as an encore. Access remains open at every level.",
  },
  {
    id: "OD06.7", studio: "Ensemble & stage", title: "Audience response", activity: "2R", view: "S10",
    task: "Adjust motion, crowd size and applause. Try the same piece with the hall hidden.",
  },
  {
    id: "OD07.1", studio: "Recording & acoustics", title: "Recording studio", activity: "45", view: "S11",
    task: "Set a count-in. Make two takes, mark the better phrase and choose a final take.",
  },
  {
    id: "OD07.2", studio: "Recording & acoustics", title: "Acoustic exploration", activity: "56", view: "S12",
    task: "Switch the same MIDI take between a studio, cathedral and historic theater.",
  },
  {
    id: "OD07.3", studio: "Recording & acoustics", title: "Audience perspective", activity: "5R", view: "S12",
    task: "Move to the balcony, then back to the stage. Keep the original performance fixed.",
  },
  {
    id: "OD07.4", studio: "Recording & acoustics", title: "A/B listening", activity: "31", view: "S11",
    task: "Choose two takes with matching settings. Hide dates and pick the smoother one.",
  },
  {
    id: "OD07.5", studio: "Recording & acoustics", title: "Music from home", activity: "36", view: "C04",
    task: "Select a range. Check the proposed meter, note spelling and fingerings before saving.",
  },
  {
    id: "OD07.6", studio: "Recording & acoustics", title: "Piano mechanics", activity: "12", view: "C03",
    task: "Freeze a note, press sustain and watch the damper example on replay.",
  },
  {
    id: "OD07.7", studio: "Recording & acoustics", title: "Personal sound", activity: "5W", view: "D02",
    task: "Choose an available piano in Kontakt or another compatible VST3 and save a preset.",
  },
  {
    id: "OD08.1", studio: "Personal instructor", title: "Teaching style", activity: "11", view: "L14",
    task: "Select tone, narration, pace and language level. Preview a cue before saving.",
  },
  {
    id: "OD08.2", studio: "Personal instructor", title: "Ask a question", activity: "12", view: "L14",
    task: "Ask about a symbol, chord or fingering. Hear the answer against the selected bar.",
  },
  {
    id: "OD08.3", studio: "Personal instructor", title: "Another explanation", activity: "36", view: "L14",
    task: "Ask for a visual example, a simpler phrase or an explanation for a younger child.",
  },
  {
    id: "OD08.4", studio: "Personal instructor", title: "Personal études", activity: "31", view: "L14",
    task: "Request a short drill by key, difficulty and hand. Keep the variation for a later retry.",
  },
  {
    id: "OD08.5", studio: "Personal instructor", title: "Habits over time", activity: "42", view: "P11",
    task: "Inspect the passages behind a suggestion. Dismiss a misleading pattern.",
  },
  {
    id: "OD08.6", studio: "Personal instructor", title: "Plan and predict", activity: "63", view: "H08",
    task: "Enter minutes, priorities and available gear. Swap a suggested task or skip it.",
  },
  {
    id: "OD08.7", studio: "Personal instructor", title: "Local coaching", activity: "1W", view: "L14",
    task: "Choose local AI where supported. A prepared lesson stays available without a model.",
  },
  {
    id: "OD09.1", studio: "Family & teachers", title: "Four hands", activity: "23", view: "P02",
    task: "Choose seats, range and starting part. Swap parts after the first pass.",
  },
  {
    id: "OD09.2", studio: "Family & teachers", title: "Asynchronous duet", activity: "42", view: "P03",
    task: "Select an approved take as a partner. Add a melody without modifying the original.",
  },
  {
    id: "OD09.3", studio: "Family & teachers", title: "Family recital", activity: "2R", view: "P05",
    task: "Arrange the running order, set applause and switch profiles between players.",
  },
  {
    id: "OD09.4", studio: "Family & teachers", title: "Shared composition", activity: "35", view: "P04",
    task: "Pass a four-bar sketch to an invited partner. Keep the original and the reply.",
  },
  {
    id: "OD09.5", studio: "Family & teachers", title: "Teacher desk", activity: "55", view: "P06",
    task: "Select a passage, add a specific goal and review an approved return take.",
  },
  {
    id: "OD09.6", studio: "Family & teachers", title: "Parent view", activity: "1R", view: "P08",
    task: "See agreed milestones, activity days and the next goal. Keep private notes hidden.",
  },
  {
    id: "OD09.7", studio: "Family & teachers", title: "Remote lesson", activity: "56", view: "P07",
    task: "Open a private score and MIDI session. Share video only by choice. Take turns if delayed.",
  },
  {
    id: "OD10.1", studio: "Conservatory & legacy", title: "Private rooms", activity: "1R", view: "P09",
    task: "Design a practice room with furniture, music stands and favorite colors.",
  },
  {
    id: "OD10.2", studio: "Conservatory & legacy", title: "Historic instruments", activity: "33", view: "D02",
    task: "Browse instrument stories and compare available sounds. Keep owned sounds accessible.",
  },
  {
    id: "OD10.3", studio: "Conservatory & legacy", title: "Music collection", activity: "44", view: "P09",
    task: "Browse collected pages, portraits and practice notes. Open a related piece.",
  },
  {
    id: "OD10.4", studio: "Conservatory & legacy", title: "Concert wardrobe", activity: "4R", view: "S01",
    task: "Dress the performer and restyle the venue. Offer a simple non-animated mode.",
  },
  {
    id: "OD10.5", studio: "Conservatory & legacy", title: "Trophies and venues", activity: "6R", view: "P09",
    task: "Display trophies, revisit historic venues or rehearse the same score privately.",
  },
  {
    id: "OD10.6", studio: "Conservatory & legacy", title: "Musical Legacy", activity: "11", view: "P10",
    task: "Browse a private timeline of firsts. Pin a milestone or remove an unwanted take.",
  },
  {
    id: "OD10.7", studio: "Conservatory & legacy", title: "Then and now", activity: "6R", view: "P10",
    task: "Compare two approved takes years apart. Show an achievement note if no media exists.",
  },
  {
    id: "OD11.1", studio: "Performance insights", title: "Timing and tempo", activity: "25", view: "P11",
    task: "Compare beat spacing, chosen tempo and gradual drift across matched takes.",
  },
  {
    id: "OD11.2", studio: "Performance insights", title: "Dynamics and balance", activity: "24", view: "P11",
    task: "Inspect relative MIDI velocities for each part. Use listening when parts overlap.",
  },
  {
    id: "OD11.3", studio: "Performance insights", title: "Finger independence", activity: "61", view: "L10",
    task: "Review a chosen exercise and optional video. Avoid assigning individual finger strength.",
  },
  {
    id: "OD11.4", studio: "Performance insights", title: "Chords and articulation", activity: "34", view: "P11",
    task: "Measure block chords and releases. Exclude rolled chords from synchrony scores.",
  },
  {
    id: "OD11.5", studio: "Performance insights", title: "Pedal and recovery", activity: "56", view: "P11",
    task: "Review pedal timing or count beats to rejoin after a planned gap. Show depth if available.",
  },
  {
    id: "OD11.6", studio: "Performance insights", title: "Reading and retention", activity: "13", view: "L03",
    task: "Compare first attempts separately from repeats, hints and delayed recall.",
  },
  {
    id: "OD11.7", studio: "Performance insights", title: "Versatility and reports", activity: "4R", view: "P12",
    task: "Choose a month or year. Compare skills, unfamiliar styles and goals with the player’s own past.",
  },
  {
    id: "OD12.1", studio: "Piano setup & access", title: "MIDI and lighted keys", activity: "11", view: "D01",
    task: "Choose a controller, key range, touch response and cue brightness. Use screen keys instead.",
  },
  {
    id: "OD12.2", studio: "Piano setup & access", title: "Pedals", activity: "56", view: "D04",
    task: "Test a three-pedal unit, its polarity and available depth. Use listening examples if absent.",
  },
  {
    id: "OD12.3", studio: "Piano setup & access", title: "Acoustic piano", activity: "14", view: "D05",
    task: "Try a short sound check. When audio is unclear, switch to self-review and omit MIDI marks.",
  },
  {
    id: "OD12.4", studio: "Piano setup & access", title: "Score displays", activity: "36", view: "D06",
    task: "Route the score to a second monitor, span an ultrawide or pair a Bluetooth page turner.",
  },
  {
    id: "OD12.5", studio: "Piano setup & access", title: "Sound and DAW", activity: "5R", view: "D03",
    task: "Choose a standalone setup or recording host. Check routing so only one piano sounds.",
  },
  {
    id: "OD12.6", studio: "Piano setup & access", title: "Stage atmosphere", activity: "6R", view: "D07",
    task: "Choose smart lighting, spatial audio or an optional VR venue. Keep a flat, still alternative.",
  },
  {
    id: "OD12.7", studio: "Piano setup & access", title: "Accessible practice", activity: "1W", view: "H12",
    task: "Save a personal preset. Offer one-hand parts, short loops and a rest without losing a place.",
  },
]
