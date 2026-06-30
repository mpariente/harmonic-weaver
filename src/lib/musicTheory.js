export const NOTES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export const CHORD_SYMBOLS = {
    maj: [''],
    min: ['−'],
    maj7: ['Δ7'],
    '7': ['7'],
    '7alt': ['7alt'],
    min7: ['−7'],
    b5: ['ø7'],
    dim: ['°7'],
    aug: ['+'],
    sus4: ['sus4'],
    '9': ['9'],
    '13': ['13'],
    b9: ['7♭9']
};

export const CHORD_GROUPS = {
    major: {
        label: 'Major Chords',
        types: [
            { id: 'maj', label: 'Major', symbol: 'C' },
            { id: 'maj7', label: 'Major 7th', symbol: 'CΔ7' },
            { id: '7', label: 'Dominant 7th', symbol: 'C7' },
            { id: '7alt', label: 'Dominant 7th Alt', symbol: 'C7alt' },
            { id: '9', label: 'Dominant 9th', symbol: 'C9' },
            { id: '13', label: 'Dominant 13th', symbol: 'C13' },
            { id: 'b9', label: 'Dominant 7♭9', symbol: 'C7♭9' }
        ]
    },
    minor: {
        label: 'Minor Chords',
        types: [
            { id: 'min', label: 'Minor', symbol: 'C−' },
            { id: 'min7', label: 'Minor 7th', symbol: 'C−7' },
            { id: 'b5', label: 'Half-Diminished', symbol: 'Cø7' }
        ]
    },
    others: {
        label: 'Other Chords',
        types: [
            { id: 'dim', label: 'Diminished', symbol: 'C°7' },
            { id: 'aug', label: 'Augmented', symbol: 'C+' },
            { id: 'sus4', label: 'Suspended 4th', symbol: 'Csus4' }
        ]
    }
};

// Semitone offsets of each major-scale degree (I..VII) from the tonic.
const MAJOR_SCALE_SEMITONES = [0, 2, 4, 5, 7, 9, 11];

// Roman-numeral labels for degrees 1..7. Accidentals shift the printed numeral.
const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ACCIDENTAL_SYMBOLS = { '-1': '♭', '0': '', '1': '♯' };
const MINOR_TYPE_IDS = ['min', 'min7', 'b5', 'dim'];

// Flat list of every chord type (id + human label + notation symbol), for the
// quality picker in the custom sub-progression editor.
export const CHORD_TYPE_OPTIONS = Object.values(CHORD_GROUPS).flatMap(group =>
    group.types.map(type => ({ id: type.id, label: type.label, symbol: CHORD_SYMBOLS[type.id][0] }))
);

// A custom sub-progression is authored as steps: { degree: 1-7, accidental: -1|0|1, typeId }.
// Render one step as a roman-numeral chord symbol, e.g. { degree: 7, accidental: -1, typeId: '7' } → "♭VII7".
export function stepToRoman(step) {
    const base = ROMAN_NUMERALS[step.degree - 1] ?? '?';
    const numeral = MINOR_TYPE_IDS.includes(step.typeId) ? base.toLowerCase() : base;
    const symbol = CHORD_SYMBOLS[step.typeId]?.[0] ?? '';
    return `${ACCIDENTAL_SYMBOLS[step.accidental] ?? ''}${numeral}${symbol}`;
}

// Display label for a whole step sequence, e.g. "ii−7 V7 IΔ7".
export const stepsToLabel = (steps) => steps.map(stepToRoman).join(' ');

// Convert a persisted custom record (with .steps) into a SUB_PROGRESSIONS_LIST entry.
export function customToListEntry(record) {
    return {
        id: record.id,
        label: stepsToLabel(record.steps),
        description: record.name,
        pattern: record.steps.map(s => CHORD_SYMBOLS[s.typeId]?.[0] ?? ''),
        degrees: record.steps.map(s => s.degree),
        accidentals: record.steps.map(s => s.accidental),
        custom: true,
    };
}

// Build the keyed generation map from a list (skips any entry without a pattern).
export const buildSubProgressionsMap = (list) => Object.fromEntries(
    list
        .filter(p => p.pattern)
        .map(p => [p.id, { name: p.label, pattern: p.pattern, degrees: p.degrees, accidentals: p.accidentals }])
);

// Unified sub-progression definitions: UI fields (label, description) + logic fields (pattern, degrees, accidentals)
export const SUB_PROGRESSIONS_LIST = [
    { id: 'ii-V-I',     label: 'ii−7 V7 IΔ7',       description: 'Classic major ii-V-I',  pattern: ['−7', '7', 'Δ7'],       degrees: [2, 5, 1] },
    { id: 'ii-V',       label: 'ii−7 V7',             description: 'ii-V cadence',           pattern: ['−7', '7'],             degrees: [2, 5] },
    { id: 'ii-V-i',     label: 'iiø7 V7alt i−7',      description: 'Minor ii-V-i',           pattern: ['ø7', '7alt', '−7'],    degrees: [2, 5, 1] },
    { id: 'IV-VII-I',   label: 'IV−7 ♭VII7 IΔ7',      description: 'Modal progression',      pattern: ['−7', '7', 'Δ7'],       degrees: [4, 7, 1], accidentals: [0, -1, 0] },
    { id: 'iii-VI-ii-V',label: 'iii−7 VI7 ii−7 V7',   description: 'Extended progression',   pattern: ['−7', '7', '−7', '7'],  degrees: [3, 6, 2, 5] }
];

// Keyed map for generation logic
export const SUB_PROGRESSIONS = buildSubProgressionsMap(SUB_PROGRESSIONS_LIST);

const INTERVAL_MAPPINGS = {
    majorThird: {
        'C': 'E', 'D♭': 'F', 'D': 'F#', 'E♭': 'G', 'E': 'G#', 'F': 'A',
        'G♭': 'B♭', 'G': 'B', 'A♭': 'C', 'A': 'C#', 'B♭': 'D', 'B': 'D#'
    },
    minorThird: {
        'C': 'E♭', 'D♭': 'E', 'D': 'F', 'E♭': 'G♭', 'E': 'G', 'F': 'A♭',
        'G♭': 'A', 'G': 'B♭', 'A♭': 'B', 'A': 'C', 'B♭': 'D♭', 'B': 'D'
    },
    perfectFifth: {
        'C': 'G', 'D♭': 'A♭', 'D': 'A', 'E♭': 'B♭', 'E': 'B', 'F': 'C',
        'G♭': 'D♭', 'G': 'D', 'A♭': 'E♭', 'A': 'E', 'B♭': 'F', 'B': 'F#'
    },
    diminishedFifth: {
        'C': 'G♭', 'D♭': 'G', 'D': 'A♭', 'E♭': 'A', 'E': 'B♭', 'F': 'B',
        'G♭': 'C', 'G': 'D♭', 'A♭': 'D', 'A': 'E♭', 'B♭': 'E', 'B': 'F'
    }
};

export function getIntervalNote(rootNote, interval, chordType) {
    if (interval === 'third') {
        const isMinorChord = ['min', 'min7', 'b5', 'dim'].includes(chordType);
        return isMinorChord
            ? INTERVAL_MAPPINGS.minorThird[rootNote]
            : INTERVAL_MAPPINGS.majorThird[rootNote];
    } else if (interval === 'fifth') {
        const isDiminishedFifth = ['b5', 'dim'].includes(chordType);
        return isDiminishedFifth
            ? INTERVAL_MAPPINGS.diminishedFifth[rootNote]
            : INTERVAL_MAPPINGS.perfectFifth[rootNote];
    }
    return rootNote;
}

export function generateScale(keyIndex) {
    const majorScalePattern = [0, 2, 4, 5, 7, 9, 11];
    return majorScalePattern.map(interval => NOTES[(keyIndex + interval) % 12]);
}

export function generateRandomChord(availableNotes, selectedTypes, slashChordSettings) {
    const randomType = selectedTypes[Math.floor(Math.random() * selectedTypes.length)];
    const randomNote = availableNotes[Math.floor(Math.random() * availableNotes.length)];
    const randomSymbol = CHORD_SYMBOLS[randomType][0];

    let chord = `${randomNote}${randomSymbol}`;

    const availableSlashOptions = Object.keys(slashChordSettings).filter(key => slashChordSettings[key]);
    if (availableSlashOptions.length > 1 && Math.random() < 0.2) {
        const slashOptions = availableSlashOptions.filter(opt => opt !== 'root');
        if (slashOptions.length > 0) {
            const randomSlashType = slashOptions[Math.floor(Math.random() * slashOptions.length)];
            const intervalNote = getIntervalNote(randomNote, randomSlashType, randomType);
            if (intervalNote) chord += `/${intervalNote}`;
        }
    }

    return chord;
}

export function generateSubProgression(subType, startingKey, subProgressions = SUB_PROGRESSIONS) {
    const template = subProgressions[subType];
    if (!template) return [];

    const keyIndex = NOTES.indexOf(startingKey);

    return template.degrees.map((degree, index) => {
        const accidental = template.accidentals?.[index] ?? 0;
        const semitone = MAJOR_SCALE_SEMITONES[degree - 1] + accidental;
        const noteIndex = ((keyIndex + semitone) % 12 + 12) % 12;
        return `${NOTES[noteIndex]}${template.pattern[index]}`;
    });
}

// Normalize a saved/shared progression to the current string[][] (bars) format.
// Old saves stored a flat string[]; wrap each chord in a single-chord bar.
export function normalizeProgression(chords) {
    if (!Array.isArray(chords) || chords.length === 0) return [];
    if (typeof chords[0] === 'string') return chords.map(c => [c]);
    return chords;
}

// Returns string[][] – each element is a bar containing 1 or 2 chord strings.
export function buildProgression({
    selectedTypes,
    subProgressionSettings,
    sequenceLength,
    selectedKey,
    slashChordSettings,
    doubleBarsEnabled = false,
    doubleBarsPercent = 20,
    subProgressions = SUB_PROGRESSIONS,
    previousChord = null,
}) {
    const availableNotes = selectedKey === 'none'
        ? NOTES
        : generateScale(NOTES.indexOf(selectedKey));

    const enabledSubProgressions = Object.keys(subProgressionSettings).filter(
        key => subProgressionSettings[key]
    );

    const bars = []; // string[][]
    let lastChord = previousChord; // last chord emitted, to avoid immediate repeats

    // Draw a random chord that differs from the previous one. Capped so a tiny
    // chord pool (e.g. a single note + type) can't loop forever.
    const drawChord = () => {
        let chord;
        for (let attempt = 0; attempt < 20; attempt++) {
            chord = generateRandomChord(availableNotes, selectedTypes, slashChordSettings);
            if (chord !== lastChord) break;
        }
        lastChord = chord;
        return chord;
    };

    const addRandomBar = () => {
        if (selectedTypes.length === 0) return;
        if (doubleBarsEnabled && Math.random() * 100 < doubleBarsPercent) {
            bars.push([drawChord(), drawChord()]);
        } else {
            bars.push([drawChord()]);
        }
    };

    if (enabledSubProgressions.length > 0) {
        let remaining = sequenceLength;
        while (remaining > 0) {
            if (remaining >= 2 && Math.random() < 0.4) {
                const subType = enabledSubProgressions[Math.floor(Math.random() * enabledSubProgressions.length)];
                const startKey = availableNotes[Math.floor(Math.random() * availableNotes.length)];
                const subProg = generateSubProgression(subType, startKey, subProgressions);
                const toAdd = Math.min(subProg.length, remaining);
                subProg.slice(0, toAdd).forEach(chord => bars.push([chord]));
                lastChord = subProg[toAdd - 1] ?? lastChord;
                remaining -= toAdd;
            } else {
                addRandomBar();
                remaining--;
            }
        }
    } else {
        for (let i = 0; i < sequenceLength; i++) addRandomBar();
    }

    return bars;
}
