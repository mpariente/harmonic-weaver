export const NOTE_FREQUENCIES = {
    'C':  65.41,
    'D♭': 69.30,
    'D':  73.42,
    'E♭': 77.78,
    'E':  82.41,
    'F':  87.31,
    'G♭': 92.50,
    'G':  98.00,
    'A♭': 103.83,
    'A':  110.00,
    'B♭': 116.54,
    'B':  123.47,
};

export function extractChordRoot(chord) {
    const main = chord.includes('/') ? chord.split('/')[0] : chord;
    const m = main.match(/^([A-G][♭#]?)/);
    return m ? m[1] : null;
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

// --- Bass voice helpers -----------------------------------------------------

// Real plucked strings are almost entirely sine waves at integer harmonics.
// Higher harmonics have faster decay — that's what separates them from buzzy synths.
// Each entry: [harmonic_number, peak_amplitude, decay_seconds]
// inharmonicity: real strings are slightly sharp at higher partials (B ≈ 0.0002)
function additivePluck(ctx, freq, time, harmonics, attackSec, inharmonicity = 0.0002) {
    harmonics.forEach(([n, amp, decaySec]) => {
        // Slight stretching of upper partials, like a real string
        const f = freq * n * Math.sqrt(1 + inharmonicity * n * n);
        const osc = ctx.createOscillator();
        const g   = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.value = f;
        g.gain.setValueAtTime(0.001, time);
        g.gain.linearRampToValueAtTime(amp, time + attackSec);
        g.gain.exponentialRampToValueAtTime(0.0001, time + decaySec);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(time);
        osc.stop(time + decaySec + 0.05);
    });
}

// V0 – "Jazz"
// Balanced jazz electric bass — think Fender Jazz Bass, fingerstyle, middle pickup.
// Dominant fundamental with gentle 2nd and barely-audible 3rd harmonic.
function bassJazz(ctx, freq, time) {
    additivePluck(ctx, freq, time, [
        [1, 0.80, 2.4],
        [2, 0.16, 1.5],
        [3, 0.06, 0.9],
    ], 0.012);
}

// V1 – "Flatwound"
// Flat-wound strings: nearly pure fundamental, very short sustain, round as a marble.
// Classic 50s/60s jazz bass — Paul Chambers, Ray Brown type tone.
function bassFlatwound(ctx, freq, time) {
    additivePluck(ctx, freq, time, [
        [1, 0.88, 1.8],
        [2, 0.05, 0.9],
    ], 0.016, 0.0001);
}

// V2 – "Fingerstyle"
// More harmonics present but they decay quickly — the characteristic "pluck"
// of a strong finger attack that brightens on the transient then mellows out.
function bassFingerstyle(ctx, freq, time) {
    additivePluck(ctx, freq, time, [
        [1, 0.70, 2.5],
        [2, 0.22, 1.6],
        [3, 0.08, 0.9],
        [4, 0.03, 0.5],
    ], 0.008, 0.0003);
}

// V3 – "Mellow"
// Tone knob fully rolled off, neck pickup. Ultra-dark and round.
// Almost a sine wave — very long attack, massive sustain.
function bassMellow(ctx, freq, time) {
    additivePluck(ctx, freq, time, [
        [1, 0.90, 3.0],
        [2, 0.03, 1.6],
    ], 0.022, 0.0001);
}

// V4 – "Precision"
// Fender P-Bass character: pronounced 2nd harmonic gives that classic mid-punch.
// Slightly shorter decay than Jazz — punchier, cuts through more.
function bassPrecision(ctx, freq, time) {
    additivePluck(ctx, freq, time, [
        [1, 0.65, 2.2],
        [2, 0.26, 1.6],
        [3, 0.08, 0.9],
        [4, 0.03, 0.5],
    ], 0.009, 0.0003);
}

// ---------------------------------------------------------------------------

export const BASS_VOICES = [
    { id: 'jazz',        label: 'Jazz'       },
    { id: 'flatwound',   label: 'Flatwound'  },
    { id: 'fingerstyle', label: 'Fingerstyle' },
    { id: 'mellow',      label: 'Mellow'     },
    { id: 'precision',   label: 'Precision'  },
];

const VOICE_FNS = [bassJazz, bassFlatwound, bassFingerstyle, bassMellow, bassPrecision];

export function scheduleBassNote(audioCtx, noteName, time, voiceIndex = 0) {
    const freq = NOTE_FREQUENCIES[noteName];
    if (!freq) return;
    const fn = VOICE_FNS[voiceIndex] ?? VOICE_FNS[0];
    fn(audioCtx, freq, time);
}
