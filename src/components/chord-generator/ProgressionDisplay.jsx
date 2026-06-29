import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause, Save, Copy, Share2, Repeat2, ExternalLink } from 'lucide-react';
import { useIsMobile } from '@/hooks/useIsMobile';
import { BASS_VOICES } from '@/lib/audioEngine';

const BassIcon = () => (
    <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <path d="M9 18V5l12-2v13" />
        <circle cx="6" cy="18" r="3" />
        <circle cx="18" cy="16" r="3" />
    </svg>
);

function formatChordJSX(chord, small = false) {
    const rs = small ? 'text-xl md:text-2xl' : 'text-2xl md:text-3xl';
    const es = small ? 'text-sm md:text-base' : 'text-base md:text-xl';
    const ss = small ? 'text-lg md:text-xl' : 'text-xl md:text-2xl';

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
    onShare,
    onExportIReal,
    currentBarIndex = -1,
    currentSubChordIndex = 0,
    bassEnabled = false,
    onBassToggle,
    bassVoice = 0,
    onBassVoiceChange,
    isInfiniteMode = false,
    onInfiniteModeToggle,
}) {
    const isMobile = useIsMobile();

    if (!progression || progression.length === 0) {
        return (
            <Card className="p-6 md:p-12 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700 text-center">
                <div className="text-slate-400 text-sm md:text-lg">
                    Click &quot;Generate Progression&quot; to create a chord progression
                </div>
            </Card>
        );
    }

    const barsPerRow = isMobile ? 2 : 4;
    const rows = [];
    for (let i = 0; i < progression.length; i += barsPerRow) {
        rows.push(progression.slice(i, i + barsPerRow));
    }

    const totalChords = progression.reduce((sum, bar) => sum + bar.length, 0);

    return (
        <Card className="p-4 md:p-8 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700 font-serif">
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
                        <div className="flex items-center gap-1">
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
                            {bassEnabled && (
                                <select
                                    value={bassVoice}
                                    onChange={(e) => onBassVoiceChange?.(Number(e.target.value))}
                                    className="h-8 rounded-md border border-slate-600 bg-slate-800 text-slate-200 text-xs px-1 focus:outline-none focus:border-amber-500"
                                >
                                    {BASS_VOICES.map((v, i) => (
                                        <option key={v.id} value={i}>{v.label}</option>
                                    ))}
                                </select>
                            )}
                        </div>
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
                    {onShare && (
                        <Button
                            onClick={onShare}
                            variant="outline"
                            className="border-slate-600 text-slate-200 hover:bg-slate-700 px-3 md:px-4"
                            size="sm"
                        >
                            <Share2 className="w-4 h-4 md:mr-2" />
                            <span className="hidden md:inline">Share</span>
                        </Button>
                    )}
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
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: rowIndex * 0.1 }}
                            className={`grid border-r-2 border-slate-500 ${barsPerRow === 2 ? 'grid-cols-2' : 'grid-cols-4'}`}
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
                                                    className={`flex-1 flex items-center justify-center p-2 md:p-4 rounded transition-colors duration-150 ${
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
