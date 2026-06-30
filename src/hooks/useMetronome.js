import { useState, useRef, useCallback, useEffect } from 'react';
import { scheduleClick } from '@/lib/audioEngine';

const LOOKAHEAD_MS = 25;
const SCHEDULE_AHEAD_S = 0.1;

/**
 * onBeat(beat, bar, time, audioCtx)
 *   beat  – 0-3 (quarter-note position within the bar, 0 = downbeat)
 *   bar   – absolute bar count since metronome started
 *   time  – scheduled Web Audio time (use for audio operations)
 *   audioCtx – the shared AudioContext
 */
export default function useMetronome({ onBeat, soundEnabled = true } = {}) {
    const [bpm, setBpmState] = useState(120);
    const [isRunning, setIsRunning] = useState(false);
    const [currentBeat, setCurrentBeat] = useState(-1);

    const bpmRef = useRef(120);
    const onBeatRef = useRef(onBeat);
    const soundEnabledRef = useRef(soundEnabled);
    const isRunningRef = useRef(false);

    useEffect(() => { soundEnabledRef.current = soundEnabled; }, [soundEnabled]);

    const audioCtxRef = useRef(null);
    const timerRef = useRef(null);
    const rafRef = useRef(null);
    const nextNoteTimeRef = useRef(0);
    const beatCountRef = useRef(0); // total beats since start
    const barCountRef = useRef(0);  // total bars since start
    const notesQueueRef = useRef([]); // { beat, time } pairs for visual sync
    const tapTimesRef = useRef([]);

    useEffect(() => { onBeatRef.current = onBeat; }, [onBeat]);

    const setBpm = useCallback((v) => {
        const clamped = Math.min(300, Math.max(30, Math.round(v)));
        bpmRef.current = clamped;
        setBpmState(clamped);
    }, []);

    const getAudioCtx = useCallback(() => {
        if (!audioCtxRef.current) {
            audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (audioCtxRef.current.state === 'suspended') {
            audioCtxRef.current.resume();
        }
        return audioCtxRef.current;
    }, []);

    // Stored in a ref so recursive setTimeout always calls the latest closure
    const runScheduler = useRef(null);
    runScheduler.current = () => {
        if (!isRunningRef.current) return;
        const audioCtx = audioCtxRef.current;
        if (!audioCtx) return;

        while (nextNoteTimeRef.current < audioCtx.currentTime + SCHEDULE_AHEAD_S) {
            const beat = beatCountRef.current % 4;
            const bar = barCountRef.current;
            const time = nextNoteTimeRef.current;

            if (soundEnabledRef.current) scheduleClick(audioCtx, time, beat === 0);
            notesQueueRef.current.push({ beat, time });

            if (onBeatRef.current) {
                onBeatRef.current(beat, bar, time, audioCtx);
            }

            nextNoteTimeRef.current += 60 / bpmRef.current;
            beatCountRef.current += 1;
            if (beatCountRef.current % 4 === 0) barCountRef.current += 1;
        }

        timerRef.current = setTimeout(runScheduler.current, LOOKAHEAD_MS);
    };

    const runDraw = useRef(null);
    runDraw.current = () => {
        if (!isRunningRef.current) return;
        const audioCtx = audioCtxRef.current;
        if (audioCtx) {
            while (
                notesQueueRef.current.length > 0 &&
                notesQueueRef.current[0].time <= audioCtx.currentTime
            ) {
                setCurrentBeat(notesQueueRef.current.shift().beat);
            }
        }
        rafRef.current = requestAnimationFrame(runDraw.current);
    };

    const start = useCallback(() => {
        const audioCtx = getAudioCtx();
        nextNoteTimeRef.current = audioCtx.currentTime + 0.05;
        beatCountRef.current = 0;
        barCountRef.current = 0;
        notesQueueRef.current = [];
        isRunningRef.current = true;
        setCurrentBeat(-1);
        setIsRunning(true);
        runScheduler.current();
        rafRef.current = requestAnimationFrame(runDraw.current);
    }, [getAudioCtx]);

    const stop = useCallback(() => {
        isRunningRef.current = false;
        clearTimeout(timerRef.current);
        cancelAnimationFrame(rafRef.current);
        notesQueueRef.current = [];
        setCurrentBeat(-1);
        setIsRunning(false);
    }, []);

    const tap = useCallback(() => {
        const now = performance.now();
        const taps = tapTimesRef.current;

        if (taps.length > 0 && now - taps[taps.length - 1] > 2500) {
            tapTimesRef.current = [now];
            return;
        }

        taps.push(now);

        if (taps.length >= 3) {
            const gaps = [];
            for (let i = 1; i < taps.length; i++) gaps.push(taps[i] - taps[i - 1]);
            const avg = gaps.reduce((a, b) => a + b) / gaps.length;
            setBpm(Math.round(60000 / avg));
        }

        if (taps.length > 8) tapTimesRef.current = taps.slice(-8);
    }, [setBpm]);

    useEffect(() => {
        return () => {
            isRunningRef.current = false;
            clearTimeout(timerRef.current);
            cancelAnimationFrame(rafRef.current);
        };
    }, []);

    return { bpm, setBpm, isRunning, start, stop, tap, currentBeat, getAudioCtx };
}
