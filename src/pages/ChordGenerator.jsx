import React, { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ChordProgression } from '@/api/entities';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { toast } from '@/components/ui/use-toast';
import { Music, Sparkles, Save, Shuffle, ChevronDown } from 'lucide-react';
import { buildShareUrl, decodeProgressionFromHash } from '@/lib/sharing';
import { CHORD_GROUPS, buildProgression } from '@/lib/musicTheory';

import ChordTypeSelector from '../components/chord-generator/ChordTypeSelector';
import ProgressionDisplay from '../components/chord-generator/ProgressionDisplay';
import GeneratorControls from '../components/chord-generator/GeneratorControls';
import SavedProgressions from '../components/chord-generator/SavedProgressions';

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
        'iii-VI-ii-V': false,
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
    const [wakeLock, setWakeLock] = useState(null);

    useEffect(() => {
        loadSavedProgressions();

        const shared = decodeProgressionFromHash();
        if (shared && shared.chords.length > 0) {
            setCurrentProgression(shared.chords);
            setSelectedKey(shared.key || 'none');
            if (shared.chord_types_used?.length) {
                setSelectedTypes(shared.chord_types_used);
            }
            setProgressionName(shared.name);
            history.replaceState(null, '', window.location.pathname + window.location.search);
            toast({
                title: 'Shared progression loaded',
                description: `"${shared.name}" was decoded from the link.`
            });
        }

        const requestWakeLock = async () => {
            try {
                if ('wakeLock' in navigator) {
                    const lock = await navigator.wakeLock.request('screen');
                    setWakeLock(lock);
                }
            } catch { /* wake lock is optional */ }
        };

        requestWakeLock();

        return () => {
            if (wakeLock) wakeLock.release();
        };
    }, []);

    useEffect(() => {
        const handleVisibilityChange = async () => {
            if (document.visibilityState === 'visible' && !wakeLock) {
                try {
                    if ('wakeLock' in navigator) {
                        const lock = await navigator.wakeLock.request('screen');
                        setWakeLock(lock);
                    }
                } catch { /* wake lock is optional */ }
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

    const handleTypeChange = (type, checked) => {
        if (checked) {
            setSelectedTypes(prev => [...prev, type]);
        } else {
            setSelectedTypes(prev => prev.filter(t => t !== type));
        }
    };

    const handleGroupToggle = (groupKey, checked) => {
        setChordGroupSettings(prev => ({ ...prev, [groupKey]: checked }));
        const groupTypeIds = CHORD_GROUPS[groupKey].types.map(t => t.id);
        if (checked) {
            setSelectedTypes(prev => [...new Set([...prev, ...groupTypeIds])]);
        } else {
            setSelectedTypes(prev => prev.filter(t => !groupTypeIds.includes(t)));
        }
    };

    const handleSlashChordChange = (slashType, checked) => {
        setSlashChordSettings(prev => ({ ...prev, [slashType]: checked }));
    };

    const handleSubProgressionChange = (subType, checked) => {
        setSubProgressionSettings(prev => ({ ...prev, [subType]: checked }));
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

        const progression = buildProgression({
            selectedTypes,
            subProgressionSettings,
            sequenceLength,
            selectedKey,
            slashChordSettings
        });

        setCurrentProgression(progression);
        setIsGenerating(false);

        const timestamp = new Date().toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit'
        });
        const keyText = selectedKey === 'none' ? 'Mixed' : selectedKey;
        setProgressionName(`${keyText} Progression ${timestamp}`);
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
                            subProgressionSettings={subProgressionSettings}
                            onSubProgressionChange={handleSubProgressionChange}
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
