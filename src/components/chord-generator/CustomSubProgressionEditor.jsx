import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from '@/components/ui/select';
import {
    CHORD_TYPE_OPTIONS,
    buildSubProgressionsMap,
    customToListEntry,
    generateSubProgression,
} from '@/lib/musicTheory';

const ROMAN_NUMERALS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII'];
const ACCIDENTALS = [
    { value: '-1', label: '♭' },
    { value: '0', label: '♮' },
    { value: '1', label: '♯' },
];

const newStep = () => ({ degree: 1, accidental: 0, typeId: 'maj7' });

// Editor for a single custom sub-progression. `initial` is a saved record (with
// .id/.name/.steps) when editing, or null when creating a new one.
export default function CustomSubProgressionEditor({ initial, onSave, onCancel }) {
    const [name, setName] = useState(initial?.name ?? '');
    const [steps, setSteps] = useState(initial?.steps ?? [newStep()]);

    const previewChords = useMemo(() => {
        if (steps.length === 0) return [];
        const entry = customToListEntry({ id: 'preview', name, steps });
        return generateSubProgression('preview', 'C', buildSubProgressionsMap([entry]));
    }, [steps, name]);

    const updateStep = (index, patch) =>
        setSteps(prev => prev.map((s, i) => (i === index ? { ...s, ...patch } : s)));
    const removeStep = (index) => setSteps(prev => prev.filter((_, i) => i !== index));
    const addStep = () => setSteps(prev => [...prev, newStep()]);

    const canSave = name.trim().length > 0 && steps.length > 0;

    const handleSave = () => {
        if (!canSave) return;
        onSave({ ...(initial ?? {}), name: name.trim(), steps });
    };

    return (
        <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            className="p-3 md:p-4 rounded-lg bg-slate-950/60 border border-amber-400/30 space-y-3 md:space-y-4"
        >
            <div className="space-y-1.5">
                <Label className="text-slate-300 text-sm">Name</Label>
                <Input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="e.g. Backdoor turnaround"
                    className="bg-slate-800 border-slate-600 text-slate-100"
                />
            </div>

            <div className="space-y-2">
                <Label className="text-slate-300 text-sm">Steps</Label>
                {steps.map((step, index) => (
                    <div key={index} className="flex items-center gap-1.5 md:gap-2">
                        <Select
                            value={String(step.degree)}
                            onValueChange={(v) => updateStep(index, { degree: Number(v) })}
                        >
                            <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-100 w-[68px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {ROMAN_NUMERALS.map((r, i) => (
                                    <SelectItem key={i} value={String(i + 1)}>{r}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={String(step.accidental)}
                            onValueChange={(v) => updateStep(index, { accidental: Number(v) })}
                        >
                            <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-100 w-[60px]">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {ACCIDENTALS.map((a) => (
                                    <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Select
                            value={step.typeId}
                            onValueChange={(v) => updateStep(index, { typeId: v })}
                        >
                            <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-100 flex-1">
                                <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                                {CHORD_TYPE_OPTIONS.map((t) => (
                                    <SelectItem key={t.id} value={t.id}>
                                        {t.label} <span className="text-amber-300 font-mono">({t.symbol || '∅'})</span>
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeStep(index)}
                            disabled={steps.length === 1}
                            className="text-slate-400 hover:text-red-400 shrink-0"
                        >
                            <Trash2 className="w-4 h-4" />
                        </Button>
                    </div>
                ))}

                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={addStep}
                    className="bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700"
                >
                    <Plus className="w-4 h-4 mr-1" /> Add step
                </Button>
            </div>

            <div className="text-sm">
                <span className="text-slate-400">Preview (in C): </span>
                <span className="font-mono text-amber-300">
                    {previewChords.length ? previewChords.join('  ') : '—'}
                </span>
            </div>

            <div className="flex justify-end gap-2">
                <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={onCancel}
                    className="text-slate-300 hover:text-slate-100"
                >
                    Cancel
                </Button>
                <Button
                    type="button"
                    size="sm"
                    onClick={handleSave}
                    disabled={!canSave}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-900 font-semibold"
                >
                    Save
                </Button>
            </div>
        </motion.div>
    );
}
