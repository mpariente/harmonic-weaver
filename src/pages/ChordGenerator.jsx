import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChordProgression } from '@/entities/ChordProgression';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { Music, Sparkles, Save, Shuffle, ChevronDown } from 'lucide-react'; // Added Shuffle import
import { buildShareUrl, decodeProgressionFromHash } from '@/lib/sharing';

import ChordTypeSelector from '../components/chord-generator/ChordTypeSelector';
import ProgressionDisplay from '../components/chord-generator/ProgressionDisplay';
import GeneratorControls from '../components/chord-generator/GeneratorControls';
import SavedProgressions from '../components/chord-generator/SavedProgressions';
// Removed SubProgressionSelector as a direct import because its logic is integrated into ChordTypeSelector

const CHORD_SYMBOLS = {
    maj: [''],
    min: ['−'], // Changed from '-'
    maj7: ['Δ7'],
    '7': ['7'],
    '7alt': ['7alt'],
    min7: ['−7'], // Changed from '-7'
    b5: ['ø7'],
    dim: ['°7'],
    aug: ['+'],
    sus4: ['sus'],
    '9': ['9'],
    '13': ['13'],
    b9: ['7♭9']
};

const NOTES = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

// Comprehensive interval mappings for accurate chord theory
const INTERVAL_MAPPINGS = {
    // Major thirds (for major and dominant chords)
    majorThird: {
        'C': 'E', 'D♭': 'F', 'D': 'F#', 'E♭': 'G', 'E': 'G#', 'F': 'A',
        'G♭': 'B♭', 'G': 'B', 'A♭': 'C', 'A': 'C#', 'B♭': 'D', 'B': 'D#'
    },
    // Minor thirds (for minor chords)
    minorThird: {
        'C': 'E♭', 'D♭': 'E', 'D': 'F', 'E♭': 'G♭', 'E': 'G', 'F': 'A♭',
        'G♭': 'A', 'G': 'B♭', 'A♭': 'B', 'A': 'C', 'B♭': 'D♭', 'B': 'D'
    },
    // Perfect fifths
    perfectFifth: {
        'C': 'G', 'D♭': 'A♭', 'D': 'A', 'E♭': 'B♭', 'E': 'B', 'F': 'C',
        'G♭': 'D♭', 'G': 'D', 'A♭': 'E♭', 'A': 'E', 'B♭': 'F', 'B': 'F#'
    },
    // Diminished fifths (for half-diminished chords)
    diminishedFifth: {
        'C': 'G♭', 'D♭': 'G', 'D': 'A♭', 'E♭': 'A', 'E': 'B♭', 'F': 'B',
        'G♭': 'C', 'G': 'D♭', 'A♭': 'D', 'A': 'E♭', 'B♭': 'E', 'B': 'F'
    }
};

// Function to get the appropriate interval note based on chord type
const getIntervalNote = (rootNote, interval, chordType) => {
    if (interval === 'third') {
        // Determine if it's a minor or major chord
        const isMinorChord = ['min', 'min7', 'b5', 'dim'].includes(chordType);
        return isMinorChord ?
            INTERVAL_MAPPINGS.minorThird[rootNote] :
            INTERVAL_MAPPINGS.majorThird[rootNote];
    } else if (interval === 'fifth') {
        // Use diminished fifth for half-diminished and diminished chords
        const isDiminishedFifth = ['b5', 'dim'].includes(chordType);
        return isDiminishedFifth ?
            INTERVAL_MAPPINGS.diminishedFifth[rootNote] :
            INTERVAL_MAPPINGS.perfectFifth[rootNote];
    }
    return rootNote;
};

// Sub-progression templates
const SUB_PROGRESSIONS = {
    'ii-V-I': {
        name: 'ii−7 V7 IΔ7', // Changed from ii⁻⁷ to ii−7
        pattern: ['−7', '7', 'Δ7'], // Changed from '-7' to '−7'
        degrees: [2, 5, 1] // Scale degrees
    },
    'ii-V': {
        name: 'ii−7 V7', // Changed from ii⁻⁷ to ii−7
        pattern: ['−7', '7'], // Changed from '-7' to '−7'
        degrees: [2, 5]
    },
    'ii-V-i': {
        name: 'iiø7 V7alt i−7', // Changed from i⁻⁷ to i−7
        pattern: ['ø7', '7alt', '−7'], // Changed from '-7' to '−7'
        degrees: [2, 5, 1]
    },
    'IV-VII-I': {
        name: 'IV−7 bVII7 IΔ7', // Changed from IV⁻⁷ to IV−7
        pattern: ['−7', '7', 'Δ7'], // Changed from '-7' to '−7'
        degrees: [4, 7, 1] // Note: 7th degree is flattened
    },
    'iii-VI-ii-V': { // New sub-progression
        name: 'iii−7 VI7 ii−7 V7', // Changed from iii⁻⁷ to iii−7 and ii⁻⁷ to ii−7
        pattern: ['−7', '7', '−7', '7'], // Changed from '-7' to '−7'
        degrees: [3, 6, 2, 5]
    }
};

export default function ChordGenerator() {
    const [selectedTypes, setSelectedTypes] = useState(['maj', 'min', 'maj7', '7']);
    const [chordGroupSettings, setChordGroupSettings] = useState({
        major: true,
        minor: true,
        others: false
    });
    const [slashChordSettings, setSlashChordSettings] = useState({
        root: true,
        third: false,
        fifth: false
    });
    const [subProgressionSettings, setSubProgressionSettings] = useState({
        'ii-V-I': false,
        'ii-V': false,
        'ii-V-i': false,
        'IV-VII-I': false,
        'iii-VI-ii-V': false, // Added new sub-progression to state
        'random': false
    });
    const [sequenceLength, setSequenceLength] = useState(16);
    const [selectedKey, setSelectedKey] = useState('none');
    const [currentProgression, setCurrentProgression] = useState([]);
    const [savedProgressions, setSavedProgressions] = useState([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentChordIndex, setCurrentChordIndex] = useState(-1);
    const [showSaveDialog, setShowSaveDialog] = useState(false);
    const [progressionName, setProgressionName] = useState('');
    const [showParameters, setShowParameters] = useState(false);

    const playIntervalRef = useRef(null);

    // Wake lock functionality
    const [wakeLock, setWakeLock] = useState(null);

    useEffect(() => {
        loadSavedProgressions();

        // Load shared progression from URL hash if present
        const shared = decodeProgressionFromHash();
        if (shared && shared.chords.length > 0) {
            setCurrentProgression(shared.chords);
            setSelectedKey(shared.key || 'none');
            if (shared.chord_types_used?.length) {
                setSelectedTypes(shared.chord_types_used);
            }
            setProgressionName(shared.name);
            // Clear the hash so refreshes don't re-trigger.
            history.replaceState(null, '', window.location.pathname + window.location.search);
            toast({
                title: 'Shared progression loaded',
                description: `"${shared.name}" was decoded from the link.`
            });
        }

        // Request wake lock when component mounts
        const requestWakeLock = async () => {
            try {
                if ('wakeLock' in navigator) {
                    const lock = await navigator.wakeLock.request('screen');
                    setWakeLock(lock);
                    console.log('Wake lock acquired');
                }
            } catch (err) {
                console.log('Wake lock failed:', err);
            }
        };

        requestWakeLock();

        // Release wake lock when component unmounts
        return () => {
            if (wakeLock) {
                wakeLock.release();
                console.log('Wake lock released');
            }
        };
    }, []); // Only runs on mount and unmount

    // Re-acquire wake lock when page becomes visible again
    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (document.visibilityState === 'visible' && !wakeLock) {
                try {
                    if ('wakeLock' in navigator) {
                        const lock = await navigator.wakeLock.request('screen');
                        setWakeLock(lock);
                        console.log('Wake lock re-acquired');
                    }
                } catch (err) {
                    console.log('Wake lock re-acquisition failed:', err);
                }
            }
        };

        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [wakeLock]); // Depends on wakeLock state

    const loadSavedProgressions = async () => {
        try {
            const progressions = await ChordProgression.list('-created_date');
            setSavedProgressions(progressions);
        } catch (error) {
            console.error('Error loading progressions:', error);
        }
    };

    const handleTypeChange = (type, checked) => {
        if (checked) {
            setSelectedTypes(prev => [...prev, type]);
        } else {
            setSelectedTypes(prev => prev.filter(t => t !== type));
        }
    };

    const handleGroupToggle = (groupKey, checked) => {
        setChordGroupSettings(prev => ({ ...prev, [groupKey]: checked }));

        // Update selected types based on group
        const groupTypes = {
            major: ['maj', 'maj7', '7', '7alt', '9', '13', 'b9'],
            minor: ['min', 'min7', 'b5'],
            others: ['dim', 'aug', 'sus4']
        };

        if (checked) {
            setSelectedTypes(prev => [...new Set([...prev, ...groupTypes[groupKey]])]);
        } else {
            setSelectedTypes(prev => prev.filter(t => !groupTypes[groupKey].includes(t)));
        }
    };

    const handleSlashChordChange = (slashType, checked) => {
        setSlashChordSettings(prev => ({ ...prev, [slashType]: checked }));
    };

    const handleSubProgressionChange = (subType, checked) => {
        setSubProgressionSettings(prev => ({ ...prev, [subType]: checked }));
    };

    const generateSubProgression = (subType, startingKey) => {
        const template = SUB_PROGRESSIONS[subType];
        if (!template) return [];

        const keyIndex = NOTES.indexOf(startingKey);
        const scale = generateScale(keyIndex);
        const progression = [];

        template.degrees.forEach((degree, index) => {
            let noteIndex;
            if (subType === 'IV-VII-I' && degree === 7) {
                // For bVII, use flattened 7th degree (minor 7th from root)
                noteIndex = (keyIndex + 10) % 12;
            } else if (subType === 'iii-VI-ii-V' && degree === 6) {
                // For VI, use a major 6th which is not a simple scale degree
                // A better approach might be to derive chord roots from the diatonic scale
                // For now, let's assume it's relative to the key.
                // Assuming degrees map to a major scale's notes relative to the key:
                // I=0, ii=2, iii=4, IV=5, V=7, VI=9, VII=11 (semitones from root)
                // For VI (A in C major), it's the 6th major scale degree.
                const scaleIndex = degree - 1; // Convert to 0-based index
                noteIndex = NOTES.indexOf(scale[scaleIndex]);
            }
            else {
                const scaleIndex = degree - 1; // Convert to 0-based index
                noteIndex = NOTES.indexOf(scale[scaleIndex]);
            }

            const note = NOTES[noteIndex];
            const chordSymbol = template.pattern[index];
            progression.push(`${note}${chordSymbol}`);
        });

        return progression;
    };

    const generateProgression = async () => {
        if (selectedTypes.length === 0 && !Object.values(subProgressionSettings).some(v => v)) {
            toast({
                title: "No options selected",
                description: "Please select chord types or sub-progressions to generate.",
                variant: "destructive"
            });
            return;
        }

        setIsGenerating(true);

        await new Promise(resolve => setTimeout(resolve, 800));

        const progression = [];
        let availableNotes = [];

        if (selectedKey === 'none') {
            availableNotes = NOTES;
        } else {
            const keyIndex = NOTES.indexOf(selectedKey);
            availableNotes = generateScale(keyIndex);
        }

        // Check if sub-progressions are enabled (excluding random)
        const enabledSubProgressions = Object.keys(subProgressionSettings).filter(
            key => subProgressionSettings[key] && key !== 'random'
        );

        let remainingChords = sequenceLength;

        // If random is selected for sub-progressions, generate all random chords
        if (subProgressionSettings.random) {
            for (let i = 0; i < sequenceLength; i++) {
                if (selectedTypes.length > 0) {
                    progression.push(generateRandomChord(availableNotes));
                }
            }
        } else if (enabledSubProgressions.length > 0) {
            // Generate sub-progressions mixed with random chords
            const subProgressionChance = 0.4;

            while (remainingChords > 0) {
                if (remainingChords >= 2 && Math.random() < subProgressionChance) {
                    const selectedSubType = enabledSubProgressions[Math.floor(Math.random() * enabledSubProgressions.length)];
                    const randomStartKey = availableNotes[Math.floor(Math.random() * availableNotes.length)];
                    const subProgression = generateSubProgression(selectedSubType, randomStartKey);

                    const chordsToAdd = Math.min(subProgression.length, remainingChords);
                    progression.push(...subProgression.slice(0, chordsToAdd));
                    remainingChords -= chordsToAdd;
                } else {
                    if (selectedTypes.length > 0) {
                        const chord = generateRandomChord(availableNotes);
                        progression.push(chord);
                    }
                    remainingChords--;
                }
            }
        } else {
            // Generate all random chords if no sub-progressions or random option selected
            for (let i = 0; i < sequenceLength; i++) {
                if (selectedTypes.length > 0) {
                    progression.push(generateRandomChord(availableNotes));
                }
            }
        }

        setCurrentProgression(progression);
        setIsGenerating(false);

        const timestamp = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
        const keyText = selectedKey === 'none' ? 'Mixed' : selectedKey;
        setProgressionName(`${keyText} Progression ${timestamp}`);
    };

    const generateRandomChord = (availableNotes) => {
        const randomType = selectedTypes[Math.floor(Math.random() * selectedTypes.length)];
        const randomNote = availableNotes[Math.floor(Math.random() * availableNotes.length)];
        const chordSymbols = CHORD_SYMBOLS[randomType];
        const randomSymbol = chordSymbols[Math.floor(Math.random() * chordSymbols.length)];

        let chord = `${randomNote}${randomSymbol}`;

        // Add slash chord with 20% probability if enabled
        const availableSlashOptions = Object.keys(slashChordSettings).filter(key => slashChordSettings[key]);
        if (availableSlashOptions.length > 1 && Math.random() < 0.2) {
            const slashOptions = availableSlashOptions.filter(opt => opt !== 'root');
            if (slashOptions.length > 0) {
                const randomSlashType = slashOptions[Math.floor(Math.random() * slashOptions.length)];
                const intervalNote = getIntervalNote(randomNote, randomSlashType, randomType);
                if (intervalNote) {
                    chord += `/${intervalNote}`;
                }
            }
        }

        return chord;
    };

    const generateScale = (keyIndex) => {
        const majorScalePattern = [0, 2, 4, 5, 7, 9, 11];
        return majorScalePattern.map(interval =>
            NOTES[(keyIndex + interval) % 12]
        );
    };

    const togglePlayback = () => {
        if (isPlaying) {
            stopPlayback();
        } else {
            startPlayback();
        }
    };

    const startPlayback = () => {
        setIsPlaying(true);
        setCurrentChordIndex(0);

        playIntervalRef.current = setInterval(() => {
            setCurrentChordIndex(prev => {
                if (prev >= currentProgression.length - 1) {
                    stopPlayback();
                    return -1;
                }
                return prev + 1;
            });
        }, 1000);
    };

    const stopPlayback = () => {
        setIsPlaying(false);
        setCurrentChordIndex(-1);
        if (playIntervalRef.current) {
            clearInterval(playIntervalRef.current);
            playIntervalRef.current = null;
        }
    };

    const handleSaveProgression = async () => {
        if (!progressionName.trim()) {
            toast({
                title: "Name required",
                description: "Please enter a name for your progression.",
                variant: "destructive"
            });
            return;
        }

        try {
            await ChordProgression.create({
                name: progressionName,
                chords: currentProgression,
                key: selectedKey,
                chord_types_used: selectedTypes,
                preset_category: 'custom'
            });

            setShowSaveDialog(false);
            setProgressionName('');
            loadSavedProgressions();

            toast({
                title: "Progression saved!",
                description: `"${progressionName}" has been saved to your collection.`
            });
        } catch (error) {
            toast({
                title: "Save failed",
                description: "There was an error saving your progression. Please try again.",
                variant: "destructive"
            });
        }
    };

    const handleCopyProgression = () => {
        const progressionText = currentProgression.join(' - ');
        navigator.clipboard.writeText(progressionText);
        toast({
            title: "Copied to clipboard",
            description: "Chord progression copied to clipboard."
        });
    };

    const handleShareProgression = async () => {
        if (currentProgression.length === 0) return;
        const url = buildShareUrl({
            name: progressionName || 'Shared Progression',
            key: selectedKey,
            chords: currentProgression,
            chord_types_used: selectedTypes
        });
        try {
            if (navigator.share) {
                await navigator.share({ title: 'Harmony Weaver', text: progressionName, url });
                return;
            }
        } catch {
            // user dismissed; fall through to clipboard
        }
        try {
            await navigator.clipboard.writeText(url);
            toast({ title: 'Share link copied', description: 'Paste it to share this progression.' });
        } catch {
            toast({ title: 'Could not copy link', description: url, variant: 'destructive' });
        }
    };

    const handlePlaySaved = (progression) => {
        setCurrentProgression(progression.chords);
        setSelectedKey(progression.key);
        setSelectedTypes(progression.chord_types_used);
        stopPlayback();

        toast({
            title: "Progression loaded",
            description: `"${progression.name}" is ready to play.`
        });
    };

    const handleToggleFavorite = async (progression) => {
        try {
            await ChordProgression.update(progression.id, {
                is_favorite: !progression.is_favorite
            });
            loadSavedProgressions();
            toast({
                title: progression.is_favorite ? "Removed from favorites" : "Added to favorites",
                description: `"${progression.name}" ${progression.is_favorite ? 'removed from' : 'added to'} favorites.`
            });
        } catch (error) {
            toast({
                title: "Update failed",
                description: "Could not update favorite status.",
                variant: "destructive"
            });
        }
    };

    const handleDeleteProgression = async (id) => {
        try {
            await ChordProgression.delete(id);
            loadSavedProgressions();
            toast({
                title: "Progression deleted",
                description: "The progression has been removed from your collection."
            });
        } catch (error) {
            toast({
                title: "Delete failed",
                description: "Could not delete the progression.",
                variant: "destructive"
            });
        }
    };

    return (
        <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800">
            <div className="container mx-auto px-3 py-4 md:px-4 md:py-6">
                {/* Header */}
                <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-center mb-6 md:mb-8"
                >
                    <div className="flex justify-center items-center gap-2 md:gap-3 mb-3">
                        <div className="p-1.5 md:p-2 rounded-full bg-gradient-to-r from-amber-500 to-amber-600">
                            <Music className="w-5 h-5 md:w-6 md:h-6 text-slate-900" />
                        </div>
                        <h1 className="text-2xl md:text-3xl lg:text-4xl font-bold bg-gradient-to-r from-amber-400 to-amber-600 bg-clip-text text-transparent">
                            Chord Generator
                        </h1>
                        <Sparkles className="w-5 h-5 md:w-6 md:h-6 text-amber-400" />
                    </div>
                    <p className="text-base md:text-lg text-slate-300 max-w-2xl mx-auto px-2">
                        Create unique chord progressions with advanced harmonic control
                    </p>
                </motion.div>

                <div className="space-y-4 md:space-y-6">
                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.05 }}
                    >
                        <Button
                            type="button"
                            onClick={() => setShowParameters(prev => !prev)}
                            variant="outline"
                            className="w-full border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800 hover:text-slate-100"
                        >
                            <span className="mr-2">Parameters</span>
                            <ChevronDown
                                className={`h-4 w-4 transition-transform ${showParameters ? 'rotate-180' : 'rotate-0'}`}
                            />
                        </Button>

                        <AnimatePresence initial={false}>
                            {showParameters && (
                                <motion.div
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    transition={{ duration: 0.2, ease: 'easeInOut' }}
                                    className="overflow-hidden mt-3"
                                >
                                    <GeneratorControls
                                        sequenceLength={sequenceLength}
                                        onSequenceLengthChange={setSequenceLength}
                                        selectedKey={selectedKey}
                                        onKeyChange={setSelectedKey}
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                    >
                        <ChordTypeSelector
                            selectedTypes={selectedTypes}
                            onTypeChange={handleTypeChange}
                            chordGroupSettings={chordGroupSettings}
                            onGroupToggle={handleGroupToggle}
                            slashChordSettings={slashChordSettings}
                            onSlashChordChange={handleSlashChordChange}
                            subProgressionSettings={subProgressionSettings} // Passed sub-progression settings
                            onSubProgressionChange={handleSubProgressionChange} // Passed sub-progression change handler
                        />
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.2 }}
                    >
                        <div className="flex justify-center">
                            <motion.div
                                whileHover={{ scale: 1.02 }}
                                whileTap={{ scale: 0.98 }}
                                className="w-full max-w-md"
                            >
                                <Button
                                    onClick={generateProgression}
                                    disabled={isGenerating}
                                    className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-900 font-bold py-3 md:py-4 text-base md:text-lg shadow-lg shadow-amber-500/25"
                                >
                                    {isGenerating ? (
                                        <>
                                            <div className="animate-spin rounded-full h-4 w-4 md:h-5 md:w-5 border-b-2 border-slate-900 mr-2 md:mr-3" />
                                            Generating...
                                        </>
                                    ) : (
                                        <>
                                            <Shuffle className="w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3" />
                                            Generate Progression
                                        </>
                                    )}
                                </Button>
                            </motion.div>
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.3 }}
                    >
                        <ProgressionDisplay
                            progression={currentProgression}
                            isPlaying={isPlaying}
                            onPlayToggle={togglePlayback}
                            onSave={() => setShowSaveDialog(true)}
                            onCopy={handleCopyProgression}
                            onShare={handleShareProgression}
                            currentChordIndex={currentChordIndex}
                        />
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.4 }}
                    >
                        <SavedProgressions
                            progressions={savedProgressions}
                            onPlay={handlePlaySaved}
                            onDelete={handleDeleteProgression}
                            onToggleFavorite={handleToggleFavorite}
                            onReload={loadSavedProgressions}
                        />
                    </motion.div>
                </div>
            </div>

            {/* Save Dialog */}
            <Dialog open={showSaveDialog} onOpenChange={setShowSaveDialog}>
                <DialogContent className="bg-slate-900 border-slate-700 mx-4">
                    <DialogHeader>
                        <DialogTitle className="text-amber-400 flex items-center text-lg">
                            <Save className="w-4 h-4 md:w-5 md:h-5 mr-2" />
                            Save Chord Progression
                        </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                        <div>
                            <label className="text-slate-200 text-sm font-medium mb-2 block">
                                Progression Name
                            </label>
                            <Input
                                value={progressionName}
                                onChange={(e) => setProgressionName(e.target.value)}
                                placeholder="Enter a name for your progression"
                                className="bg-slate-800 border-slate-600 text-slate-200"
                            />
                        </div>
                        <div className="flex justify-end gap-3">
                            <Button
                                variant="outline"
                                onClick={() => setShowSaveDialog(false)}
                                className="border-slate-600 text-slate-300"
                            >
                                Cancel
                            </Button>
                            <Button
                                onClick={handleSaveProgression}
                                className="bg-amber-600 hover:bg-amber-700 text-slate-900"
                            >
                                Save Progression
                            </Button>
                        </div>
                    </div>
                </DialogContent>
            </Dialog>
        </div>
    );
}
