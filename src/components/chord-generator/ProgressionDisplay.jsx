import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause, Save, Copy, Repeat2, ExternalLink } from 'lucide-react';

const BassIcon = () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
    </svg>
);

function formatChordJSX(chord, small = false) {
    const rs = small ? 'text-sm md:text-2xl' : 'text-lg md:text-3xl';
    const es = small ? 'text-[0.6rem] md:text-base' : 'text-xs md:text-xl';
    const ss = small ? 'text-xs md:text-xl' : 'text-base md:text-2xl';

    if (chord.includes('/')) {
        const [main, bassNote] = chord.split('/');
        const rootMatch = main.match(/^([A-G][♭#]?)/);
        const root = rootMatch ? rootMatch[1] : '';
        const ext = main.slice(root.length);
        return (
            <span>
                <span className={rs}>{root}</span>
                <span className={`${es} relative`} style={{ top: '0.3em' }}>{ext}</span>
                <span className={ss}>/</span>
                <span className={ss}>{bassNote}</span>
            </span>
        );
    }
    const rootMatch = chord.match(/^([A-G][♭#]?)/);
    const root = rootMatch ? rootMatch[1] : '';
    const ext = chord.slice(root.length);
    return (
        <span>
            <span className={rs}>{root}</span>
            <span className={`${es} relative`} style={{ top: '0.3em' }}>{ext}</span>
        </span>
    );
}

export default function ProgressionDisplay({
    progression,       // string[][]
    isPlaying,
    onPlayToggle,
    onSave,
    onCopy,
    onExportIReal,
    currentBarIndex = -1,
    currentSubChordIndex = 0,
    bassEnabled = false,
    onBassToggle,
    isInfiniteMode = false,
    onInfiniteModeToggle,
}) {
    const BARS_PER_ROW = 4;
    const cardRef = useRef(null);
    const rowRefs = useRef([]);
    const prevRowRef = useRef(-1);

    // Auto-scroll to follow playback, keeping at least one lookahead row visible below
    // the current bar. In infinite mode the chords roll in place, so we leave it alone.
    useEffect(() => {
        if (isInfiniteMode) return;
        if (currentBarIndex < 0) { prevRowRef.current = -1; return; }

        const currentRow = Math.floor(currentBarIndex / BARS_PER_ROW);
        if (currentRow === prevRowRef.current) return; // only react when the row changes
        const wrappedToTop = currentRow < prevRowRef.current;
        prevRowRef.current = currentRow;

        // Chart (re)starts at the top — jump back up to the beginning.
        if (currentRow === 0 || wrappedToTop) {
            cardRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
            return;
        }

        // Reveal the row just after the current one so there's always a row of lookahead.
        const totalRows = Math.ceil((progression?.length ?? 0) / BARS_PER_ROW);
        const lookaheadRow = Math.min(currentRow + 1, totalRows - 1);
        rowRefs.current[lookaheadRow]?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, [currentBarIndex, isInfiniteMode, progression]);

    if (!progression || progression.length === 0) {
        return (
            <Card className="p-6 md:p-12 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700 text-center">
                <div className="text-slate-400 text-sm md:text-lg">
                    Click &quot;Generate Progression&quot; to create a chord progression
                </div>
            </Card>
        );
    }

    const barsPerRow = BARS_PER_ROW;
    const rows = [];
    for (let i = 0; i < progression.length; i += barsPerRow) {
        rows.push(progression.slice(i, i + barsPerRow));
    }

    const totalChords = progression.reduce((sum, bar) => sum + bar.length, 0);

    return (
        <Card ref={cardRef} className="scroll-mt-4 p-3 md:p-8 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700 font-serif">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-8 gap-4">
                <h3 className="text-lg md:text-2xl font-bold text-amber-400 flex items-center">
                    <span className="w-2 h-2 md:w-3 md:h-3 bg-amber-400 rounded-full mr-2 md:mr-3" />
                    Generated Progression
                </h3>
                <div className="flex gap-2 md:gap-3 w-full md:w-auto flex-wrap">
                    <Button
                        onClick={onPlayToggle}
                        className="bg-amber-600 hover:bg-amber-700 text-slate-900 font-semibold px-4 md:px-6 flex-1 md:flex-none"
                        size="sm"
                    >
                        {isPlaying ? (
                            <><Pause className="w-4 h-4 mr-2" />Pause</>
                        ) : (
                            <><Play className="w-4 h-4 mr-2" />Play</>
                        )}
                    </Button>

                    {onInfiniteModeToggle && (
                        <Button
                            onClick={onInfiniteModeToggle}
                            size="sm"
                            variant="outline"
                            className={`px-3 border transition-colors ${
                                isInfiniteMode
                                    ? 'border-amber-500 text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                                    : 'border-slate-600 text-slate-400 hover:bg-slate-700'
                            }`}
                            title="Roll new chords every 4 bars"
                        >
                            <Repeat2 className="w-4 h-4" />
                            <span className="hidden md:inline ml-2">Infinite</span>
                        </Button>
                    )}

                    {onBassToggle && (
                        <Button
                            onClick={onBassToggle}
                            size="sm"
                            variant="outline"
                            className={`px-3 border transition-colors ${
                                bassEnabled
                                    ? 'border-amber-500 text-amber-400 bg-amber-500/10 hover:bg-amber-500/20'
                                    : 'border-slate-600 text-slate-400 hover:bg-slate-700'
                            }`}
                            title="Play bass on beats 1 & 3"
                        >
                            <BassIcon />
                            <span className="hidden md:inline ml-2">Bass</span>
                        </Button>
                    )}

                    <Button
                        onClick={onCopy}
                        variant="outline"
                        className="border-slate-600 text-slate-200 hover:bg-slate-700 px-3 md:px-4"
                        size="sm"
                    >
                        <Copy className="w-4 h-4 md:mr-2" />
                        <span className="hidden md:inline">Copy</span>
                    </Button>
                    {onExportIReal && (
                        <Button
                            onClick={onExportIReal}
                            variant="outline"
                            className="border-slate-600 text-slate-200 hover:bg-slate-700 px-3 md:px-4"
                            size="sm"
                            title="Open in iReal Pro"
                        >
                            <ExternalLink className="w-4 h-4 md:mr-2" />
                            <span className="hidden md:inline">iReal Pro</span>
                        </Button>
                    )}
                    <Button
                        onClick={onSave}
                        variant="outline"
                        className="border-amber-600 text-amber-400 hover:bg-amber-600/10 px-3 md:px-4"
                        size="sm"
                    >
                        <Save className="w-4 h-4 md:mr-2" />
                        <span className="hidden md:inline">Save</span>
                    </Button>
                </div>
            </div>

            <div className="space-y-2 md:space-y-4">
                <AnimatePresence>
                    {rows.map((row, rowIndex) => (
                        <motion.div
                            key={rowIndex}
                            ref={el => (rowRefs.current[rowIndex] = el)}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: rowIndex * 0.1 }}
                            className="grid grid-cols-4 border-r-2 border-slate-500"
                        >
                            {row.map((bar, colIndex) => {
                                const barIndex = rowIndex * barsPerRow + colIndex;
                                const isActiveBar = currentBarIndex === barIndex;

                                return (
                                    <motion.div
                                        key={barIndex}
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ opacity: 1, scale: isActiveBar ? 1.03 : 1 }}
                                        transition={{ delay: barIndex * 0.04, type: 'spring', stiffness: 300, damping: 22 }}
                                        className={`relative flex gap-1 border-l-2 transition-all duration-200 min-h-[72px] md:min-h-[100px] ${
                                            colIndex === 0 ? 'border-slate-500' : 'border-slate-700'
                                        } ${isActiveBar ? 'bg-amber-500/10' : ''}`}
                                    >
                                        {bar.map((chord, ci) => {
                                            const isActiveChord = isActiveBar && currentSubChordIndex === ci;
                                            const isDouble = bar.length === 2;

                                            return (
                                                <div
                                                    key={ci}
                                                    className={`flex-1 flex items-center justify-center p-1 md:p-4 rounded transition-colors duration-150 ${
                                                        isActiveChord && isDouble ? 'bg-amber-500/20' : ''
                                                    }`}
                                                >
                                                    <div className={`font-bold transition-colors ${
                                                        isActiveChord ? 'text-amber-300' : 'text-slate-100'
                                                    }`}>
                                                        {formatChordJSX(chord, isDouble)}
                                                    </div>
                                                </div>
                                            );
                                        })}

                                        {isActiveBar && (
                                            <motion.div
                                                initial={{ scale: 0 }}
                                                animate={{ scale: 1 }}
                                                className="absolute -top-1 -right-1 w-2 h-2 md:w-3 md:h-3 bg-amber-400 rounded-full"
                                            />
                                        )}
                                    </motion.div>
                                );
                            })}
                        </motion.div>
                    ))}
                </AnimatePresence>
            </div>

            <div className="mt-4 md:mt-6 flex justify-center">
                <div className="text-slate-400 text-xs md:text-sm text-center">
                    {progression.length} bars • {totalChords} chords
                    {isPlaying
                        ? isInfiniteMode ? ' • Infinite mode' : ' • Playing'
                        : isInfiniteMode ? ' • Infinite mode on' : ' • Click play to practice'
                    }
                </div>
            </div>
        </Card>
    );
}
