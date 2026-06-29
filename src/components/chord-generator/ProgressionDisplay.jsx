import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Play, Pause, Save, Copy, Share2 } from 'lucide-react';

const useIsMobile = (breakpoint = 768) => {
    const [isMobile, setIsMobile] = React.useState(() =>
        typeof window === 'undefined' ? false : window.innerWidth < breakpoint
    );
    React.useEffect(() => {
        const mq = window.matchMedia(`(max-width: ${breakpoint - 1}px)`);
        const update = () => setIsMobile(mq.matches);
        update();
        mq.addEventListener('change', update);
        return () => mq.removeEventListener('change', update);
    }, [breakpoint]);
    return isMobile;
};

const formatChord = (chord) => {
    // Handle slash chords
    if (chord.includes('/')) {
        const [mainChord, bassNote] = chord.split('/');
        const rootMatch = mainChord.match(/^([A-G][♭#]?)/);
        const root = rootMatch ? rootMatch[1] : '';
        const extension = mainChord.slice(root.length);
        
        return (
            <span>
                <span className="text-3xl md:text-4xl">{root}</span>
                <span className="text-xl md:text-2xl relative" style={{ top: '0.3em' }}>
                    {extension.replace('−', '−')}
                </span>
                <span className="text-2xl md:text-3xl">/</span>
                <span className="text-2xl md:text-3xl">{bassNote}</span>
            </span>
        );
    }
    
    // Regular chord formatting
    const rootMatch = chord.match(/^([A-G][♭#]?)/);
    const root = rootMatch ? rootMatch[1] : '';
    const extension = chord.slice(root.length);
    
    return (
        <span>
            <span className="text-3xl md:text-4xl">{root}</span>
            <span className="text-xl md:text-2xl relative" style={{ top: '0.3em' }}>
                {extension.replace('−', '−')}
            </span>
        </span>
    );
};

export default function ProgressionDisplay({ 
    progression, 
    isPlaying, 
    onPlayToggle, 
    onSave, 
    onCopy,
    onShare,
    currentChordIndex = -1 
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

    // Group chords into rows of 4 for desktop, 2 for mobile
    const chordsPerRow = isMobile ? 2 : 4;
    const chordRows = [];

    for (let i = 0; i < progression.length; i += chordsPerRow) {
        chordRows.push(progression.slice(i, i + chordsPerRow));
    }

    return (
        <Card className="p-4 md:p-8 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700 font-serif">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 md:mb-8 gap-4">
                <h3 className="text-lg md:text-2xl font-bold text-amber-400 flex items-center">
                    <span className="w-2 h-2 md:w-3 md:h-3 bg-amber-400 rounded-full mr-2 md:mr-3"></span>
                    Generated Progression
                </h3>
                <div className="flex gap-2 md:gap-3 w-full md:w-auto">
                    <Button
                        onClick={onPlayToggle}
                        className="bg-amber-600 hover:bg-amber-700 text-slate-900 font-semibold px-4 md:px-6 flex-1 md:flex-none"
                        size="sm"
                    >
                        {isPlaying ? (
                            <>
                                <Pause className="w-4 h-4 mr-2" />
                                Pause
                            </>
                        ) : (
                            <>
                                <Play className="w-4 h-4 mr-2" />
                                Play
                            </>
                        )}
                    </Button>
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
                    {chordRows.map((row, rowIndex) => (
                        <motion.div
                            key={rowIndex}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: rowIndex * 0.1 }}
                            className={`grid ${chordsPerRow === 2 ? 'grid-cols-2' : 'grid-cols-4'} border-r-2 border-slate-500`}
                        >
                            {row.map((chord, colIndex) => {
                                const chordIndex = rowIndex * chordsPerRow + colIndex;
                                return (
                                    <motion.div
                                        key={chordIndex}
                                        initial={{ opacity: 0, scale: 0.8 }}
                                        animate={{ 
                                            opacity: 1, 
                                            scale: currentChordIndex === chordIndex ? 1.05 : 1
                                        }}
                                        transition={{ 
                                            delay: chordIndex * 0.05,
                                            type: "spring",
                                            stiffness: 300,
                                            damping: 20
                                        }}
                                        className={`relative flex items-center justify-center p-4 md:p-8 border-l-2 transition-all duration-300 ${
                                            colIndex === 0 ? 'border-slate-500' : 'border-slate-700'
                                        } ${
                                            currentChordIndex === chordIndex
                                                ? 'bg-amber-500/20'
                                                : ''
                                        }`}
                                    >
                                        <div className={`font-bold transition-colors ${
                                            currentChordIndex === chordIndex ? 'text-amber-300' : 'text-slate-100'
                                        }`}>
                                            {formatChord(chord)}
                                        </div>
                                        {currentChordIndex === chordIndex && (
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
                    {progression.length} chords • Click play to hear the progression
                </div>
            </div>
        </Card>
    );
}