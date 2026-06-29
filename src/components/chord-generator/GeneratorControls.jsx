import React from 'react';
import { Card } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Settings } from 'lucide-react';

const KEYS = ['C', 'D♭', 'D', 'E♭', 'E', 'F', 'G♭', 'G', 'A♭', 'A', 'B♭', 'B'];

export default function GeneratorControls({ 
    sequenceLength, 
    onSequenceLengthChange,
    selectedKey,
    onKeyChange
}) {
    return (
        <Card className="p-4 md:p-6 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
            <h3 className="text-lg md:text-xl font-semibold text-amber-400 mb-4 md:mb-6 flex items-center">
                <Settings className="w-4 h-4 md:w-5 md:h-5 mr-2 md:mr-3" />
                Parameters
            </h3>
            
            <div className="space-y-4 md:space-y-6">
                <div>
                    <Label className="text-slate-200 text-sm font-medium mb-2 md:mb-3 block">
                        Length: <span className="text-amber-400">{sequenceLength} chords</span>
                    </Label>
                    <Slider
                        value={[sequenceLength]}
                        onValueChange={(value) => onSequenceLengthChange(value[0])}
                        min={8}
                        max={64}
                        step={1}
                        className="w-full"
                    />
                    <div className="flex justify-between text-xs text-slate-400 mt-1">
                        <span>8</span>
                        <span>64</span>
                    </div>
                </div>

                <div>
                    <Label className="text-slate-200 text-sm font-medium mb-2 md:mb-3 block">
                        Key Signature
                    </Label>
                    <Select value={selectedKey} onValueChange={onKeyChange}>
                        <SelectTrigger className="bg-slate-800 border-slate-600 text-slate-200">
                            <SelectValue placeholder="Select key" />
                        </SelectTrigger>
                        <SelectContent className="bg-slate-800 border-slate-600">
                            <SelectItem value="none" className="text-slate-200 focus:bg-slate-700">
                                None (All Keys)
                            </SelectItem>
                            {KEYS.map(key => (
                                <SelectItem key={key} value={key} className="text-slate-200 focus:bg-slate-700">
                                    {key} Major
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>
        </Card>
    );
}