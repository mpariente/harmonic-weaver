import React from 'react';
import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Checkbox } from '@/components/ui/checkbox';
import { TrendingUp } from 'lucide-react';
import { CHORD_GROUPS, SUB_PROGRESSIONS_LIST } from '@/lib/musicTheory';

export default function ChordTypeSelector({
    selectedTypes,
    onTypeChange,
    chordGroupSettings,
    onGroupToggle,
    slashChordSettings,
    onSlashChordChange,
    subProgressionSettings,
    onSubProgressionChange
}) {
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
                    {SUB_PROGRESSIONS_LIST.map((subProg, index) => (
                        <motion.div
                            key={subProg.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className="flex items-center justify-between p-3 md:p-4 rounded-lg bg-slate-800/50 border border-slate-600/30 hover:border-amber-400/30 transition-all duration-300"
                        >
                            <div className="flex-1">
                                <Label className="text-slate-200 font-medium text-sm md:text-base cursor-pointer font-mono">
                                    {subProg.label}
                                </Label>
                                <p className="text-slate-400 text-xs md:text-sm mt-1">
                                    {subProg.description}
                                </p>
                            </div>
                            <Checkbox
                                checked={subProgressionSettings[subProg.id]}
                                onCheckedChange={(checked) => onSubProgressionChange(subProg.id, checked)}
                                className="border-slate-400 data-[state=checked]:bg-amber-500 data-[state=checked]:border-amber-500"
                            />
                        </motion.div>
                    ))}
                </div>
            </Card>
        </div>
    );
}
