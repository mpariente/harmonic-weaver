import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Slider } from '@/components/ui/slider';
import { Play, Square, Volume2, VolumeX } from 'lucide-react';

export default function Metronome({
    bpm,
    setBpm,
    isRunning,
    onStart,
    onStop,
    onTap,
    currentBeat, // 0-3, -1 when stopped
    soundEnabled,
    onSoundToggle,
}) {
    const handleBpmChange = (value) => setBpm(value[0]);

    const BEAT_COUNT = 4;
    const beats = Array.from({ length: BEAT_COUNT }, (_, i) => i);

    return (
        <Card className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
            <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                    <span className="text-amber-400 font-semibold text-sm md:text-base">Metronome</span>
                    <button
                        onClick={onSoundToggle}
                        className={`transition-colors ${soundEnabled ? 'text-slate-400 hover:text-slate-200' : 'text-slate-600 hover:text-slate-400'}`}
                        title={soundEnabled ? 'Mute click' : 'Unmute click'}
                    >
                        {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                    </button>
                </div>

                {/* Beat dots */}
                <div className="flex gap-2">
                    {beats.map((i) => {
                        const active = isRunning && currentBeat === i;
                        const isDownbeat = i === 0;
                        return (
                            <motion.div
                                key={i}
                                animate={active ? { scale: [1, 1.45, 1], opacity: [1, 1, 0.5] } : { scale: 1, opacity: 0.25 }}
                                transition={{ duration: 0.12, ease: 'easeOut' }}
                                className={`rounded-full ${isDownbeat ? 'w-4 h-4' : 'w-3 h-3'} ${
                                    active
                                        ? isDownbeat ? 'bg-amber-400' : 'bg-amber-500/80'
                                        : 'bg-slate-600'
                                }`}
                            />
                        );
                    })}
                </div>
            </div>

            <div className="flex items-center gap-4 mb-4">
                {/* BPM value */}
                <div className="text-center min-w-[56px]">
                    <div className="text-2xl md:text-3xl font-bold text-slate-100 tabular-nums">{bpm}</div>
                    <div className="text-xs text-slate-500">BPM</div>
                </div>

                {/* Slider */}
                <div className="flex-1">
                    <Slider
                        value={[bpm]}
                        onValueChange={handleBpmChange}
                        min={30}
                        max={300}
                        step={1}
                        className="w-full"
                    />
                    <div className="flex justify-between text-xs text-slate-500 mt-1">
                        <span>30</span>
                        <span>300</span>
                    </div>
                </div>
            </div>

            <div className="flex gap-2">
                <Button
                    onClick={isRunning ? onStop : onStart}
                    size="sm"
                    className={`flex-1 font-semibold ${
                        isRunning
                            ? 'bg-slate-700 hover:bg-slate-600 text-slate-200'
                            : 'bg-amber-600 hover:bg-amber-700 text-slate-900'
                    }`}
                >
                    {isRunning ? (
                        <><Square className="w-3 h-3 mr-2" />Stop</>
                    ) : (
                        <><Play className="w-3 h-3 mr-2" />Start</>
                    )}
                </Button>

                <Button
                    onClick={onTap}
                    size="sm"
                    variant="outline"
                    className="flex-1 border-slate-600 text-slate-200 hover:bg-slate-700 font-semibold active:bg-amber-600/20 active:border-amber-500"
                >
                    Tap
                </Button>

                <Button
                    onClick={() => setBpm(bpm - 1)}
                    size="sm"
                    variant="outline"
                    className="border-slate-600 text-slate-400 hover:bg-slate-700 px-2"
                    aria-label="Decrease BPM"
                >
                    −
                </Button>
                <Button
                    onClick={() => setBpm(bpm + 1)}
                    size="sm"
                    variant="outline"
                    className="border-slate-600 text-slate-400 hover:bg-slate-700 px-2"
                    aria-label="Increase BPM"
                >
                    +
                </Button>
            </div>
        </Card>
    );
}
