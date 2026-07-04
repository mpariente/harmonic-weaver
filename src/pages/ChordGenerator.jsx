import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChordProgression, SubProgression } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { Music, Sparkles, Save, Shuffle, ChevronDown } from 'lucide-react';
import { buildShareUrl, buildIRealUrl, decodeProgressionFromHash } from '@/lib/sharing';
import { CHORD_GROUPS, SUB_PROGRESSIONS_LIST, buildProgression, normalizeProgression, customToListEntry, buildSubProgressionsMap } from '@/lib/musicTheory';
import { scheduleBeat1Bass, scheduleBeat3Bass, loadBassSamples, stopBass } from '@/lib/audioEngine';
import useMetronome from '@/hooks/useMetronome';

import ChordTypeSelector from '../components/chord-generator/ChordTypeSelector';
import ProgressionDisplay from '../components/chord-generator/ProgressionDisplay';
import GeneratorControls from '../components/chord-generator/GeneratorControls';
import SavedProgressions from '../components/chord-generator/SavedProgressions';
import Metronome from '../components/chord-generator/Metronome';

export default function ChordGenerator() {
    const [selectedTypes, setSelectedTypes] = useState(['maj7', '7', 'min7']);
    const [chordGroupSettings, setChordGroupSettings] = useState({
        major: true, minor: true, others: false
    });
    const [slashChordSettings, setSlashChordSettings] = useState({
        root: true, third: false, fifth: false
    });
    const [subProgressionSettings, setSubProgressionSettings] = useState({
        'ii-V-I': false, 'ii-V': false, 'ii-V-i': false,
        'IV-VII-I': false, 'iii-VI-ii-V': false
    });
    const [customSubProgressions, setCustomSubProgressions] = useState([]);

    // Built-in entries followed by user-defined ones.
    const subProgressionsList = useMemo(
        () => [...SUB_PROGRESSIONS_LIST, ...customSubProgressions.map(customToListEntry)],
        [customSubProgressions]
    );

    // Generation lookup map (built-ins + custom), passed into buildProgression.
    const subProgressionsMap = useMemo(
        () => buildSubProgressionsMap(subProgressionsList),
        [subProgressionsList]
    );
    const [sequenceLength, setSequenceLength] = useState(32);
    const [selectedKey, setSelectedKey] = useState('none');
    const [doubleBarsEnabled, setDoubleBarsEnabled] = useState(false);
    const [doubleBarsPercent, setDoubleBarsPercent] = useState(20);
    const [bassEnabled, setBassEnabled] = useState(true);
    const [metronomeSound, setMetronomeSound] = useState(false);

    // progression: string[][] (array of bars, each bar has 1-2 chord strings)
    const [currentProgression, setCurrentProgression] = useState([]);
    const [savedProgressions, setSavedProgressions] = useState([]);
    const [isGenerating, setIsGenerating] = useState(false);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentBarIndex, setCurrentBarIndex] = useState(-1);
    const [currentSubChordIndex, setCurrentSubChordIndex] = useState(0);
    const [showSaveDialog, setShowSaveDialog] = useState(false);
    const [progressionName, setProgressionName] = useState('');
    const [showParameters, setShowParameters] = useState(false);
    const [wakeLock, setWakeLock] = useState(null);
    const [isInfiniteMode, setIsInfiniteMode] = useState(true);

    // Refs for use inside onBeat callback (avoids stale closures)
    const isPlayingRef = useRef(false);
    const progressionRef = useRef([]);
    const bassEnabledRef = useRef(false);
    const bassPrevMidiRef = useRef(null); // last bass MIDI note, for voice leading
    const playbackStartBarRef = useRef(0);
    const stopMetronomeRef = useRef(null);
    const getAudioCtxRef = useRef(null);
    const isInfiniteModeRef = useRef(false);
    const genParamsRef = useRef({});
    const windowSizeRef = useRef(0);       // fixed bar count that triggers the shift
    const lookaheadAppendedRef = useRef(false); // whether we've appended the lookahead chunk
    const progressionDisplayRef = useRef(null); // for auto-scrolling to generated chords

    useEffect(() => { progressionRef.current = currentProgression; }, [currentProgression]);
    useEffect(() => {
        bassEnabledRef.current = bassEnabled;
        if (bassEnabled) loadBassSamples(getAudioCtxRef.current());
    }, [bassEnabled]);
    useEffect(() => { isPlayingRef.current = isPlaying; }, [isPlaying]);
    useEffect(() => { isInfiniteModeRef.current = isInfiniteMode; }, [isInfiniteMode]);
    useEffect(() => {
        genParamsRef.current = {
            selectedTypes,
            subProgressionSettings,
            selectedKey,
            slashChordSettings,
            doubleBarsEnabled,
            doubleBarsPercent,
            subProgressions: subProgressionsMap,
        };
    }, [selectedTypes, subProgressionSettings, selectedKey, slashChordSettings, doubleBarsEnabled, doubleBarsPercent, subProgressionsMap]);

    // Called by the metronome scheduler on every quarter note
    const onBeat = useCallback((beat, bar, time, audioCtx) => {
        const prog = progressionRef.current;

        if (beat === 0) {
            if (!isPlayingRef.current) return;
            const barInProg = bar - playbackStartBarRef.current;

            if (barInProg >= windowSizeRef.current) {
                if (isInfiniteModeRef.current) {
                    // Roll: drop oldest 4 bars (already played), append 4 new as next lookahead.
                    // prog may already be windowSize+4 (lookahead visible), so slice(4) restores
                    // it to windowSize, then adding nextChunk keeps it at windowSize+4.
                    const params = genParamsRef.current;
                    const nextChunk = buildProgression({ ...params, sequenceLength: 4, previousChord: prog.at(-1)?.at(-1) ?? null });
                    const newProg = [...prog.slice(4), ...nextChunk];
                    playbackStartBarRef.current += 4;
                    progressionRef.current = newProg;
                    setCurrentProgression(newProg);
                    const newBarInProg = bar - playbackStartBarRef.current;
                    setCurrentBarIndex(newBarInProg);
                    setCurrentSubChordIndex(0);
                    if (bassEnabledRef.current) {
                        scheduleBeat1Bass(audioCtx, newProg[newBarInProg][0], time, bassPrevMidiRef);
                    }
                    return;
                }
                // End of progression – stop playback
                isPlayingRef.current = false;
                setIsPlaying(false);
                setCurrentBarIndex(-1);
                setCurrentSubChordIndex(0);
                if (bassEnabledRef.current) stopBass(audioCtx);
                stopMetronomeRef.current?.();
                return;
            }

            // Lookahead: after the first 4 bars, append the next chunk to the display so the
            // user can see upcoming chords before they need to play them.
            if (isInfiniteModeRef.current && barInProg === 4 && !lookaheadAppendedRef.current) {
                const params = genParamsRef.current;
                const nextChunk = buildProgression({ ...params, sequenceLength: 4, previousChord: prog.at(-1)?.at(-1) ?? null });
                const newProg = [...prog, ...nextChunk];
                progressionRef.current = newProg;
                setCurrentProgression(newProg);
                lookaheadAppendedRef.current = true;
            }

            setCurrentBarIndex(barInProg);
            setCurrentSubChordIndex(0);

            if (bassEnabledRef.current) {
                scheduleBeat1Bass(audioCtx, prog[barInProg][0], time, bassPrevMidiRef);
            }
        }

        if (beat === 2) {
            if (!isPlayingRef.current) return;
            const barInProg = bar - playbackStartBarRef.current;
            if (barInProg < 0 || barInProg >= prog.length) return;

            const barData = prog[barInProg];

            if (barData.length === 2) {
                setCurrentSubChordIndex(1);
            }

            if (bassEnabledRef.current) {
                if (barData.length > 1) {
                    // Double bar: beat 3 plays root (or slash bass) of the second chord
                    scheduleBeat1Bass(audioCtx, barData[1], time, bassPrevMidiRef);
                } else {
                    // Single bar: beat 3 plays the fifth of the chord
                    scheduleBeat3Bass(audioCtx, barData[0], time, bassPrevMidiRef);
                }
            }
        }
    }, []);

    const metronome = useMetronome({ onBeat, soundEnabled: metronomeSound });
    stopMetronomeRef.current = metronome.stop;
    getAudioCtxRef.current = metronome.getAudioCtx;

    useEffect(() => {
        loadSavedProgressions();
        loadCustomSubProgressions();

        const shared = decodeProgressionFromHash();
        if (shared && shared.chords.length > 0) {
            setCurrentProgression(normalizeProgression(shared.chords));
            setSelectedKey(shared.key || 'none');
            if (shared.chord_types_used?.length) setSelectedTypes(shared.chord_types_used);
            setProgressionName(shared.name);
            history.replaceState(null, '', window.location.pathname + window.location.search);
            toast({ title: 'Shared progression loaded', description: `"${shared.name}" was decoded from the link.` });
        }

        const requestWakeLock = async () => {
            try {
                if ('wakeLock' in navigator) {
                    const lock = await navigator.wakeLock.request('screen');
                    setWakeLock(lock);
                }
            } catch { /* optional */ }
        };
        requestWakeLock();

        return () => { if (wakeLock) wakeLock.release(); };
    }, []);

    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (document.visibilityState === 'visible' && !wakeLock) {
                try {
                    if ('wakeLock' in navigator) {
                        const lock = await navigator.wakeLock.request('screen');
                        setWakeLock(lock);
                    }
                } catch { /* optional */ }
            }
        };
        document.addEventListener('visibilitychange', handleVisibilityChange);
        return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
    }, [wakeLock]);

    const loadSavedProgressions = async () => {
        try {
            const progressions = await ChordProgression.list('-created_date');
            setSavedProgressions(progressions);
        } catch (error) {
            console.error('Error loading progressions:', error);
        }
    };

    const loadCustomSubProgressions = async () => {
        try {
            const records = await SubProgression.list('-created_date');
            setCustomSubProgressions(records);
        } catch (error) {
            console.error('Error loading custom sub-progressions:', error);
        }
    };

    const handleSaveCustomSubProgression = async ({ id, name, steps }) => {
        try {
            if (id) {
                await SubProgression.update(id, { name, steps });
            } else {
                await SubProgression.create({ name, steps });
            }
            await loadCustomSubProgressions();
            toast({ title: 'Sub-progression saved', description: `"${name}" is ready to use.` });
        } catch (error) {
            console.error('Error saving custom sub-progression:', error);
            toast({ title: 'Could not save', description: 'Something went wrong saving the sub-progression.', variant: 'destructive' });
        }
    };

    const handleDeleteCustomSubProgression = async (id) => {
        try {
            await SubProgression.delete(id);
            setSubProgressionSettings(prev => {
                const next = { ...prev };
                delete next[id];
                return next;
            });
            await loadCustomSubProgressions();
        } catch (error) {
            console.error('Error deleting custom sub-progression:', error);
        }
    };

    const handleTypeChange = (type, checked) => {
        setSelectedTypes(prev => checked ? [...prev, type] : prev.filter(t => t !== type));
    };

    const handleGroupToggle = (groupKey, checked) => {
        setChordGroupSettings(prev => ({ ...prev, [groupKey]: checked }));
        const ids = CHORD_GROUPS[groupKey].types.map(t => t.id);
        setSelectedTypes(prev =>
            checked ? [...new Set([...prev, ...ids])] : prev.filter(t => !ids.includes(t))
        );
    };

    const handleSlashChordChange = (slashType, checked) => {
        setSlashChordSettings(prev => ({ ...prev, [slashType]: checked }));
    };

    const handleSubProgressionChange = (subType, checked) => {
        setSubProgressionSettings(prev => ({ ...prev, [subType]: checked }));
    };

    const generateProgression = async () => {
        if (selectedTypes.length === 0 && !Object.values(subProgressionSettings).some(v => v)) {
            toast({ title: 'No options selected', description: 'Please select chord types or sub-progressions to generate.', variant: 'destructive' });
            return;
        }

        setIsGenerating(true);
        stopPlayback();
        await new Promise(resolve => setTimeout(resolve, 800));

        const progression = buildProgression({
            selectedTypes,
            subProgressionSettings,
            sequenceLength,
            selectedKey,
            slashChordSettings,
            doubleBarsEnabled,
            doubleBarsPercent,
            subProgressions: subProgressionsMap,
        });

        setCurrentProgression(progression);
        setIsGenerating(false);

        const timestamp = new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
        const keyText = selectedKey === 'none' ? 'Mixed' : selectedKey;
        setProgressionName(`${keyText} Progression ${timestamp}`);

        // Scroll the generated progression into view after it renders.
        requestAnimationFrame(() => {
            progressionDisplayRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        });
    };

    const startPlayback = () => {
        if (currentProgression.length === 0) return;
        playbackStartBarRef.current = 0;
        windowSizeRef.current = currentProgression.length;
        lookaheadAppendedRef.current = false;
        bassPrevMidiRef.current = null;
        isPlayingRef.current = true;
        setIsPlaying(true);
        setCurrentBarIndex(0);
        setCurrentSubChordIndex(0);
        metronome.start();
    };

    const stopPlayback = () => {
        isPlayingRef.current = false;
        setIsPlaying(false);
        setCurrentBarIndex(-1);
        setCurrentSubChordIndex(0);
        if (bassEnabledRef.current) stopBass(metronome.getAudioCtx());
        metronome.stop();
    };

    const togglePlayback = () => {
        if (isPlaying) stopPlayback();
        else startPlayback();
    };

    const handleSaveProgression = async () => {
        if (!progressionName.trim()) {
            toast({ title: 'Name required', description: 'Please enter a name for your progression.', variant: 'destructive' });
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
            toast({ title: 'Progression saved!', description: `"${progressionName}" has been saved to your collection.` });
        } catch {
            toast({ title: 'Save failed', description: 'There was an error saving your progression.', variant: 'destructive' });
        }
    };

    const handleCopyProgression = () => {
        // Flatten bars to a readable chord list
        const text = currentProgression.map(bar => bar.join(' | ')).join(' - ');
        navigator.clipboard.writeText(text);
        toast({ title: 'Copied to clipboard', description: 'Chord progression copied to clipboard.' });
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
        } catch { /* user dismissed */ }
        try {
            await navigator.clipboard.writeText(url);
            toast({ title: 'Share link copied', description: 'Paste it to share this progression.' });
        } catch {
            toast({ title: 'Could not copy link', description: url, variant: 'destructive' });
        }
    };

    const handleExportIReal = () => {
        if (currentProgression.length === 0) return;
        const url = buildIRealUrl({
            name: progressionName,
            key: selectedKey,
            chords: currentProgression
        });
        if (!url) return;
        // Trigger the custom-scheme link so iReal Pro picks it up.
        const a = document.createElement('a');
        a.href = url;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        a.remove();
        toast({ title: 'Opening in iReal Pro', description: url });
    };

    const handlePlaySaved = (progression) => {
        stopPlayback();
        setCurrentProgression(normalizeProgression(progression.chords));
        setSelectedKey(progression.key);
        setSelectedTypes(progression.chord_types_used);
        toast({ title: 'Progression loaded', description: `"${progression.name}" is ready to play.` });
    };

    const handleToggleFavorite = async (progression) => {
        try {
            await ChordProgression.update(progression.id, { is_favorite: !progression.is_favorite });
            loadSavedProgressions();
            toast({
                title: progression.is_favorite ? 'Removed from favorites' : 'Added to favorites',
                description: `"${progression.name}" ${progression.is_favorite ? 'removed from' : 'added to'} favorites.`
            });
        } catch {
            toast({ title: 'Update failed', description: 'Could not update favorite status.', variant: 'destructive' });
        }
    };

    const handleDeleteProgression = async (id) => {
        try {
            await ChordProgression.delete(id);
            loadSavedProgressions();
            toast({ title: 'Progression deleted', description: 'The progression has been removed from your collection.' });
        } catch {
            toast({ title: 'Delete failed', description: 'Could not delete the progression.', variant: 'destructive' });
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
                    {/* Parameters toggle */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
                        <Button
                            type="button"
                            onClick={() => setShowParameters(prev => !prev)}
                            variant="outline"
                            className="w-full border-slate-700 bg-slate-900/70 text-slate-200 hover:bg-slate-800 hover:text-slate-100"
                        >
                            <span className="mr-2">Parameters</span>
                            <ChevronDown className={`h-4 w-4 transition-transform ${showParameters ? 'rotate-180' : 'rotate-0'}`} />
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
                                        doubleBarsEnabled={doubleBarsEnabled}
                                        onDoubleBarsChange={setDoubleBarsEnabled}
                                        doubleBarsPercent={doubleBarsPercent}
                                        onDoubleBarsPercentChange={setDoubleBarsPercent}
                                    />
                                </motion.div>
                            )}
                        </AnimatePresence>
                    </motion.div>

                    {/* Chord type selector */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
                        <ChordTypeSelector
                            selectedTypes={selectedTypes}
                            onTypeChange={handleTypeChange}
                            chordGroupSettings={chordGroupSettings}
                            onGroupToggle={handleGroupToggle}
                            slashChordSettings={slashChordSettings}
                            onSlashChordChange={handleSlashChordChange}
                            subProgressionSettings={subProgressionSettings}
                            onSubProgressionChange={handleSubProgressionChange}
                            subProgressionsList={subProgressionsList}
                            onSaveCustom={handleSaveCustomSubProgression}
                            onDeleteCustom={handleDeleteCustomSubProgression}
                        />
                    </motion.div>

                    {/* Generate button */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
                        <div className="flex justify-center">
                            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} className="w-full max-w-md">
                                <Button
                                    onClick={generateProgression}
                                    disabled={isGenerating}
                                    className="w-full bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-600 hover:to-amber-700 text-slate-900 font-bold py-3 md:py-4 text-base md:text-lg shadow-lg shadow-amber-500/25"
                                >
                                    {isGenerating ? (
                                        <><div className="animate-spin rounded-full h-4 w-4 md:h-5 md:w-5 border-b-2 border-slate-900 mr-2 md:mr-3" />Generating...</>
                                    ) : (
                                        <><Shuffle className="w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3" />Generate Progression</>
                                    )}
                                </Button>
                            </motion.div>
                        </div>
                    </motion.div>

                    {/* Metronome */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}>
                        <Metronome
                            bpm={metronome.bpm}
                            setBpm={metronome.setBpm}
                            isRunning={metronome.isRunning}
                            onStart={metronome.start}
                            onStop={metronome.stop}
                            onTap={metronome.tap}
                            currentBeat={metronome.currentBeat}
                            soundEnabled={metronomeSound}
                            onSoundToggle={() => setMetronomeSound(v => !v)}
                        />
                    </motion.div>

                    {/* Progression display */}
                    <motion.div ref={progressionDisplayRef} className="scroll-mt-4" initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
                        <ProgressionDisplay
                            progression={currentProgression}
                            isPlaying={isPlaying}
                            onPlayToggle={togglePlayback}
                            onSave={() => setShowSaveDialog(true)}
                            onCopy={handleCopyProgression}
                            onExportIReal={handleExportIReal}
                            currentBarIndex={currentBarIndex}
                            currentSubChordIndex={currentSubChordIndex}
                            bassEnabled={bassEnabled}
                            onBassToggle={() => setBassEnabled(prev => !prev)}
                            isInfiniteMode={isInfiniteMode}
                            onInfiniteModeToggle={() => setIsInfiniteMode(prev => !prev)}
                        />
                    </motion.div>

                    {/* Saved progressions */}
                    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}>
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
                            <label className="text-slate-200 text-sm font-medium mb-2 block">Progression Name</label>
                            <Input
                                value={progressionName}
                                onChange={(e) => setProgressionName(e.target.value)}
                                placeholder="Enter a name for your progression"
                                className="bg-slate-800 border-slate-600 text-slate-200"
                                onKeyDown={(e) => e.key === 'Enter' && handleSaveProgression()}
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
