/**
 * Tiny helpers for moving progressions in/out of the app without a backend:
 *   - exportProgressions  : download a JSON file of all saved items
 *   - importProgressionsFromFile : ingest a previously-exported JSON
 *   - encodeProgressionToHash / decodeProgressionFromHash :
 *       compact shareable URL fragment for a single progression
 */
import { ChordProgression } from '@/api/entities';

const EXPORT_VERSION = 1;

export async function exportProgressions() {
    const progressions = await ChordProgression.list('-created_date');
    const payload = {
        app: 'harmony-weaver',
        version: EXPORT_VERSION,
        exported_at: new Date().toISOString(),
        progressions
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `harmony-weaver-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    return progressions.length;
}

export async function importProgressionsFromFile(file) {
    const text = await file.text();
    const payload = JSON.parse(text);
    if (payload?.app !== 'harmony-weaver' || !Array.isArray(payload.progressions)) {
        throw new Error('Not a Harmony Weaver export file.');
    }
    // Strip ids to avoid collisions; everything gets fresh ones.
    const records = payload.progressions.map(({ id: _id, ...rest }) => rest);
    await ChordProgression.bulkCreate(records);
    return records.length;
}

// --- Share-link encoding ----------------------------------------------------

function utf8ToBase64Url(str) {
    const bytes = new TextEncoder().encode(str);
    let bin = '';
    for (const b of bytes) bin += String.fromCharCode(b);
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToUtf8(str) {
    const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
    const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return new TextDecoder().decode(bytes);
}

export function encodeProgressionToHash(progression) {
    const minimal = {
        n: progression.name,
        k: progression.key,
        c: progression.chords,
        t: progression.chord_types_used
    };
    return `#p=${utf8ToBase64Url(JSON.stringify(minimal))}`;
}

export function decodeProgressionFromHash(hash = window.location.hash) {
    const m = hash.match(/[#&]p=([^&]+)/);
    if (!m) return null;
    try {
        const obj = JSON.parse(base64UrlToUtf8(m[1]));
        return {
            name: obj.n ?? 'Shared Progression',
            key: obj.k ?? 'none',
            chords: Array.isArray(obj.c) ? obj.c : [],
            chord_types_used: Array.isArray(obj.t) ? obj.t : []
        };
    } catch {
        return null;
    }
}

export function buildShareUrl(progression) {
    const { origin, pathname } = window.location;
    return `${origin}${pathname}${encodeProgressionToHash(progression)}`;
}

// --- iReal Pro export -------------------------------------------------------
// Builds an `irealbook://` URL in the open (non-obfuscated) format that the
// iReal Pro app can import directly. See the debug notes: the composer field
// must never be empty, and the `#` in chords like F#7 must be escaped so it
// isn't treated as a URL fragment.

// App uses Unicode music glyphs; iReal Pro expects ASCII chord shorthand.
function chordToIReal(chord) {
    return chord
        .replace(/♭/g, 'b')   // flats:  B♭ -> Bb, 7♭9 -> 7b9
        .replace(/−/g, '-')   // minor:  C−7 -> C-7 (U+2212 minus sign)
        .replace(/Δ/g, '^')   // major7: CΔ7 -> C^7
        .replace(/ø/g, 'h')   // half-diminished: Cø7 -> Ch7
        .replace(/°/g, 'o');  // diminished: C°7 -> Co7
}

export function buildIRealUrl({ name, key, chords }) {
    if (!Array.isArray(chords) || chords.length === 0) return null;

    const title = (name && name.trim()) || 'Harmony Weaver Progression';
    const composer = 'Unknown'; // MUST NOT be empty or iReal Pro silently skips import
    const style = 'Medium Swing';
    const irealKey = key && key !== 'none' ? key.replace(/♭/g, 'b') : 'C';

    // iReal Pro sizes each measure by how many cells its text fills, then packs
    // as many as fit per row. A lone chord + 1 space is narrow, so it crams 8
    // per line. Padding a single-chord bar with 3 trailing spaces makes each
    // measure occupy a full quarter of the row, yielding 4 bars per line. A
    // two-chord bar already fills the row with a single space between chords.
    const measures = chords.map(bar =>
        bar.length === 2
            ? bar.map(chordToIReal).join(' ')
            : `${chordToIReal(bar[0])}   `
    );

    let body = '[T44*A';
    measures.forEach((measure, i) => {
        if (i > 0) body += '|';
        body += measure;
    });
    body += 'Z';

    const enc = encodeURIComponent;
    return `irealbook://${enc(title)}=${enc(composer)}=${enc(style)}=${enc(irealKey)}=n=${enc(body)}`;
}
