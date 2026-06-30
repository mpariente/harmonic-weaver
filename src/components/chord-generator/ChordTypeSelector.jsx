import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { TrendingUp, Pencil, Trash2, Plus } from 'lucide-react';
import { CHORD_GROUPS } from '@/lib/musicTheory';
import CustomSubProgressionEditor from './CustomSubProgressionEditor';

export default function ChordTypeSelector({
    selectedTypes,
    onTypeChange,
    chordGroupSettings,
    onGroupToggle,
    slashChordSettings,
    onSlashChordChange,
    subProgressionSettings,
    onSubProgressionChange,
    subProgressionsList,
    onSaveCustom,
    onDeleteCustom
}) {
    // null = closed, 'new' = creating, or a record being edited.
    const [editing, setEditing] = useState(null);

    const handleSave = async (record) => {
        await onSaveCustom(record);
        setEditing(null);
    };

    return (
        <div className="space-y-4 md:space-y-6">
            {/* Chord Types */}
            <Card className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
                <h3 className="text-lg md:text-xl font-semibold text-amber-400 mb-4 md:mb-6 flex items-center">
                    <span className="w-2 h-2 bg-amber-400 rounded-full mr-2 md:mr-3"></span>
                    Chord Types
                </h3>

                <div className="space-y-6 md:space-y-8">
                    {Object.entries(CHORD_GROUPS).map(([groupKey, group]) => (
                        <div key={groupKey} className="space-y-3 md:space-y-4">
                            <div className="flex items-center justify-between">
                                <Label className="text-slate-200 font-medium text-base md:text-lg">
                                    {group.label}
                                </Label>
                                <Switch
                                    checked={chordGroupSettings[groupKey]}
                                    onCheckedChange={(checked) => onGroupToggle(groupKey, checked)}
                                    className="data-[state=checked]:bg-amber-500"
                                />
                            </div>

                            {chordGroupSettings[groupKey] && (
                                <motion.div
                                    initial={{ opacity: 0, height: 0 }}
                                    animate={{ opacity: 1, height: 'auto' }}
                                    className="grid grid-cols-1 gap-2 md:gap-3 pl-3 md:pl-4 border-l-2 border-amber-400/30"
                                >
                                    {group.types.map((type) => (
                                        <div key={type.id} className="flex items-center space-x-2 md:space-x-3 p-2 md:p-3 rounded-lg bg-slate-800/50 border border-slate-600/30">
                                            <Checkbox
                                                id={type.id}
                                                checked={selectedTypes.includes(type.id)}
                                                onCheckedChange={(checked) => onTypeChange(type.id, checked)}
                                                className="border-slate-400 data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
                                            />
                                            <Label htmlFor={type.id} className="text-slate-200 font-medium cursor-pointer flex-1 text-sm md:text-base">
                                                {type.label}
                                                <span className="text-amber-300 ml-1 md:ml-2 font-mono text-xs md:text-sm">({type.symbol})</span>
                                            </Label>
                                        </div>
                                    ))}
                                </motion.div>
                            )}
                        </div>
                    ))}
                </div>
            </Card>

            {/* Slash Chords */}
            <Card className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
                <div className="flex items-center justify-between mb-4 md:mb-6">
                    <h4 className="text-lg md:text-xl font-semibold text-amber-400">
                        Slash Chords
                    </h4>
                    <Switch
                        checked={Object.values(slashChordSettings).some(v => v)}
                        onCheckedChange={(checked) => {
                            if (!checked) {
                                onSlashChordChange('root', false);
                                onSlashChordChange('third', false);
                                onSlashChordChange('fifth', false);
                            } else {
                                onSlashChordChange('root', true);
                            }
                        }}
                        className="data-[state=checked]:bg-amber-500"
                    />
                </div>
                <div className="space-y-2 md:space-y-3">
                    <div className="flex items-center justify-between p-2 md:p-3 rounded-lg bg-slate-800/50">
                        <Label className="text-slate-200 font-medium text-sm md:text-base">Over Root</Label>
                        <Checkbox
                            checked={slashChordSettings.root}
                            onCheckedChange={(checked) => onSlashChordChange('root', checked)}
                            className="border-slate-400 data-[state=checked]:bg-amber-500"
                        />
                    </div>
                    <div className="flex items-center justify-between p-2 md:p-3 rounded-lg bg-slate-800/50">
                        <Label className="text-slate-200 font-medium text-sm md:text-base">Over Third</Label>
                        <Checkbox
                            checked={slashChordSettings.third}
                            onCheckedChange={(checked) => onSlashChordChange('third', checked)}
                            className="border-slate-400 data-[state=checked]:bg-amber-500"
                        />
                    </div>
                    <div className="flex items-center justify-between p-2 md:p-3 rounded-lg bg-slate-800/50">
                        <Label className="text-slate-200 font-medium text-sm md:text-base">Over Fifth</Label>
                        <Checkbox
                            checked={slashChordSettings.fifth}
                            onCheckedChange={(checked) => onSlashChordChange('fifth', checked)}
                            className="border-slate-400 data-[state=checked]:bg-amber-500"
                        />
                    </div>
                </div>
            </Card>

            {/* Sub-Progressions */}
            <Card className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
                <div className="flex items-center justify-between mb-4 md:mb-6">
                    <h4 className="text-lg md:text-xl font-semibold text-amber-400 flex items-center">
                        <TrendingUp className="w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3" />
                        Sub-Progressions
                    </h4>
                    <Switch
                        checked={Object.values(subProgressionSettings).some(v => v)}
                        onCheckedChange={(checked) => {
                            if (!checked) {
                                Object.keys(subProgressionSettings).forEach(key => {
                                    onSubProgressionChange(key, false);
                                });
                            }
                        }}
                        className="data-[state=checked]:bg-amber-500"
                    />
                </div>

                <div className="space-y-3 md:space-y-4">
                    {subProgressionsList.map((subProg, index) => (
                        <React.Fragment key={subProg.id}>
                            <motion.div
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: index * 0.05 }}
                                className="flex items-center justify-between gap-2 p-3 md:p-4 rounded-lg bg-slate-800/50 border border-slate-600/30 hover:border-amber-400/30 transition-all duration-300"
                            >
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2">
                                        <Label className="text-slate-200 font-medium text-sm md:text-base cursor-pointer font-mono truncate">
                                            {subProg.label}
                                        </Label>
                                        {subProg.custom && (
                                            <Badge variant="outline" className="border-amber-400/50 text-amber-300 text-[10px] px-1.5 py-0 shrink-0">
                                                Custom
                                            </Badge>
                                        )}
                                    </div>
                                    <p className="text-slate-400 text-xs md:text-sm mt-1 truncate">
                                        {subProg.description}
                                    </p>
                                </div>
                                {subProg.custom && (
                                    <>
                                        <Button
                                            variant="ghost" size="icon"
                                            onClick={() => setEditing(editing?.id === subProg.id ? null : subProg)}
                                            className="text-slate-400 hover:text-amber-300 shrink-0 h-8 w-8"
                                        >
                                            <Pencil className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            variant="ghost" size="icon"
                                            onClick={() => onDeleteCustom(subProg.id)}
                                            className="text-slate-400 hover:text-red-400 shrink-0 h-8 w-8"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </>
                                )}
                                <Checkbox
                                    checked={!!subProgressionSettings[subProg.id]}
                                    onCheckedChange={(checked) => onSubProgressionChange(subProg.id, checked)}
                                    className="border-slate-400 data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500 shrink-0"
                                />
                            </motion.div>
                            {editing?.id === subProg.id && (
                                <CustomSubProgressionEditor
                                    initial={editing}
                                    onSave={handleSave}
                                    onCancel={() => setEditing(null)}
                                />
                            )}
                        </React.Fragment>
                    ))}

                    {editing === 'new' ? (
                        <CustomSubProgressionEditor
                            initial={null}
                            onSave={handleSave}
                            onCancel={() => setEditing(null)}
                        />
                    ) : (
                        <Button
                            variant="outline"
                            onClick={() => setEditing('new')}
                            className="w-full bg-slate-800/50 border-dashed border-slate-600 text-slate-200 hover:border-amber-400/50 hover:text-amber-300"
                        >
                            <Plus className="w-4 h-4 mr-2" /> Add custom sub-progression
                        </Button>
                    )}
                </div>
            </Card>
        </div>
    );
}
