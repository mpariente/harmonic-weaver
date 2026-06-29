


Here's a complete summary of what's been built in Harmony Weaver:

Core Music Logic (ChordGenerator.jsx)
Chord generation engine:

12-tone chromatic scale using flats (C, D♭, D, E♭…)
13 chord types across 3 groups: Major (maj, maj7, 7, 7alt, 9, 13, 7♭9), Minor (min, min7, ø7), Others (°7, +, sus)
Full interval theory — lookup tables for major/minor thirds, perfect/diminished fifths, so slash chords are harmonically correct per chord quality
Generation modes:

Random mode — generates random chords from selected types/keys
Sub-progressions (40% insertion chance when mixed): ii−V−I, ii−V, minor ii−V−i (with ø7 and 7alt), modal IV−♭VII−I, and iii−VI−ii−V
Scale-constrained generation (major scale pattern [0,2,4,5,7,9,11]) or all 12 keys
Slash chords: 20% probability, with options for root/third/fifth bass notes, correctly interval-mapped

UI & UX
Real Book-style notation — root notes large, extensions (Δ7, −7, ø7) styled smaller and subscript-aligned; uses Unicode-safe minus sign (−)
Chord type selector with group toggles (switches) + individual checkboxes
Slash chords section — master toggle + per-interval checkboxes
Sub-progressions section — master toggle + per-template checkboxes
Responsive grid display — 2 chords/row on mobile, 4 on desktop, with play/copy/save controls and animated highlighting of the currently playing chord
Mobile-optimized — tighter spacing (~20% smaller), hidden labels on icon buttons
Generate button positioned between chord selection and the progression display
Playback & Persistence
Playback — timed interval stepping through chords (1s each) with visual highlight
Wake Lock API — keeps the phone screen awake, with automatic re-acquisition on visibility change
Save/load — progressions stored via ChordProgression entity (name, chords, key, types used, category, favorite flag)
Saved progressions list — sorted by favorite then date, with play/favorite/delete actions
Copy to clipboard for easy sharing
Technical Choices
React + Tailwind + Framer Motion for the stack
Deep navy + warm gold color palette (studio gear inspired)
Pure functions at top of file keep music theory separate from UI — all components are presentational and swappable
Entity-backed persistence via Base44 SDK (ChordProgression.list/create/update/delete)
No external audio engine — playback is visual stepping, no Web Audio synthesis yet