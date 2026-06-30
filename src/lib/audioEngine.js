// --- Note / pitch-class helpers ---------------------------------------------

// Pitch-class index (0 = C … 11 = B), keyed by the ASCII spelling used in the
// sample file names.
const PC_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];

// Map any spelling we might receive (unicode ♭/♯ from the app, or ASCII b/#)
// to a pitch class 0–11.
const PITCH_CLASS = {
    'C': 0, 'B#': 0,
    'C#': 1, 'Db': 1, 'D♭': 1, 'C♯': 1,
    'D': 2,
    'D#': 3, 'Eb': 3, 'E♭': 3, 'D♯': 3,
    'E': 4, 'Fb': 4,
    'F': 5, 'E#': 5,
    'F#': 6, 'Gb': 6, 'G♭': 6, 'F♯': 6,
    'G': 7,
    'G#': 8, 'Ab': 8, 'A♭': 8, 'G♯': 8,
    'A': 9,
    'A#': 10, 'Bb': 10, 'B♭': 10, 'A♯': 10,
    'B': 11, 'Cb': 11,
};

export function extractChordRoot(chord) {
    const main = chord.includes('/') ? chord.split('/')[0] : chord;
    const m = main.match(/^([A-G][♭#♯b]?)/);
    return m ? m[1] : null;
}

function pitchClassOf(noteName) {
    const pc = PITCH_CLASS[noteName];
    return pc === undefined ? null : pc;
}

export function scheduleClick(audioCtx, time, accent = false) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.frequency.value = accent ? 1100 : 800;
    gain.gain.setValueAtTime(accent ? 0.55 : 0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.05);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(time);
    osc.stop(time + 0.06);
}

// --- Double-bass sampler ----------------------------------------------------

// The recorded samples span a contiguous range from G1 to G3 (every semitone
// in between is present), so any chord root can be played at its true pitch in
// at least one octave — no pitch-shifting needed.
const MIDI_LOW = 31;   // G1
const MIDI_HIGH = 55;  // G3

// MIDI number → "<NoteName><octave>" sample file (scientific pitch, C4 = 60).
function midiToSampleName(midi) {
    const pc = midi % 12;
    const octave = Math.floor(midi / 12) - 1;
    return `${PC_NAMES[pc]}${octave}`;
}

// Decoded samples, keyed by MIDI number: { buffer, onset } where `onset` is the
// time (seconds) of the note's actual attack within the buffer.
const samples = new Map();
let loadPromise = null;

// MP3 encoding prepends a small amount of silence (encoder delay), and the raw
// recordings may have a little lead-in too. Find the first sample that crosses
// an audible threshold so playback can start exactly on the attack — otherwise
// the bass lags the click by that silent offset.
function detectOnset(buffer) {
    const data = buffer.getChannelData(0);
    const threshold = 0.02;
    for (let i = 0; i < data.length; i++) {
        if (Math.abs(data[i]) >= threshold) {
            // Back up ~2 ms so we don't clip the very start of the transient.
            return Math.max(0, i / buffer.sampleRate - 0.002);
        }
    }
    return 0;
}

// Fetch + decode every sample once. Safe to call repeatedly; resolves when all
// buffers are ready. Playback silently no-ops until this has resolved.
export function loadBassSamples(audioCtx) {
    if (loadPromise) return loadPromise;
    const tasks = [];
    for (let midi = MIDI_LOW; midi <= MIDI_HIGH; midi++) {
        const name = midiToSampleName(midi);
        const task = fetch(`${import.meta.env.BASE_URL}samples/double-bass/${name}.mp3`)
            .then((r) => r.arrayBuffer())
            .then((buf) => audioCtx.decodeAudioData(buf))
            .then((decoded) => { samples.set(midi, { buffer: decoded, onset: detectOnset(decoded) }); })
            .catch((err) => { console.error(`Failed to load bass sample ${name}`, err); });
        tasks.push(task);
    }
    loadPromise = Promise.all(tasks);
    return loadPromise;
}

// Pick the octave of `pc` (within the sample range) whose pitch is closest to
// the previously played note, so the bass walks by the smallest interval.
function closestMidi(pc, prevMidi) {
    const candidates = [];
    for (let midi = MIDI_LOW; midi <= MIDI_HIGH; midi++) {
        if (midi % 12 === pc) candidates.push(midi);
    }
    if (candidates.length === 0) return null;
    // No previous note: start from a comfortable low-mid register (~E2).
    const target = prevMidi == null ? 40 : prevMidi;
    let best = candidates[0];
    let bestDist = Infinity;
    for (const midi of candidates) {
        const dist = Math.abs(midi - target);
        if (dist < bestDist) {
            bestDist = dist;
            best = midi;
        }
    }
    return best;
}

// The single bass note currently sounding. Each new note fades this one out so
// successive roots don't ring over each other.
let activeVoice = null;
const RELEASE_SEC = 0.05;

// Fade out and stop the active note so it ends by `time`.
function releaseActive(time) {
    if (!activeVoice) return;
    const { source, gain } = activeVoice;
    const fadeStart = Math.max(time - RELEASE_SEC, source.context.currentTime);
    gain.gain.cancelScheduledValues(fadeStart);
    gain.gain.setValueAtTime(gain.gain.value, fadeStart);
    gain.gain.linearRampToValueAtTime(0.0001, time);
    source.stop(time + 0.02);
    activeVoice = null;
}

// Stop any sounding bass note immediately (e.g. when playback stops).
export function stopBass(audioCtx) {
    releaseActive(audioCtx.currentTime + RELEASE_SEC);
}

// Schedule a bass note at `time`. `prevRef` is a ref-like object ({ current })
// holding the MIDI number of the last note played, used for voice leading and
// updated in place.
export function scheduleBassNote(audioCtx, noteName, time, prevRef) {
    const pc = pitchClassOf(noteName);
    if (pc == null) return;
    const midi = closestMidi(pc, prevRef?.current ?? null);
    if (midi == null) return;
    if (prevRef) prevRef.current = midi;

    const sample = samples.get(midi);
    if (!sample) return; // samples not loaded yet

    // Silence the previous note right as this one begins.
    releaseActive(time);

    const src = audioCtx.createBufferSource();
    src.buffer = sample.buffer;
    const gain = audioCtx.createGain();
    gain.gain.value = 0.9;
    src.connect(gain);
    gain.connect(audioCtx.destination);
    // Skip the leading silence so the attack lands precisely on `time`.
    src.start(time, sample.onset);
    activeVoice = { source: src, gain };
}
