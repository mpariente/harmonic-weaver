import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Play, Heart, Trash2, Music4, Download, Upload } from 'lucide-react';
import { format } from 'date-fns';
import { toast } from '@/components/ui/use-toast';
import { exportProgressions, importProgressionsFromFile } from '@/lib/sharing';

export default function SavedProgressions({ progressions, onPlay, onDelete, onToggleFavorite, onReload }) {
    const fileInputRef = React.useRef(null);

    const handleExport = async () => {
        try {
            const count = await exportProgressions();
            toast({ title: 'Exported', description: `${count} progression${count === 1 ? '' : 's'} downloaded.` });
        } catch (err) {
            toast({ title: 'Export failed', description: String(err?.message ?? err), variant: 'destructive' });
        }
    };

    const handleImportClick = () => fileInputRef.current?.click();

    const handleImportChange = async (event) => {
        const file = event.target.files?.[0];
        event.target.value = '';
        if (!file) return;
        try {
            const count = await importProgressionsFromFile(file);
            toast({ title: 'Imported', description: `${count} progression${count === 1 ? '' : 's'} added.` });
            onReload?.();
        } catch (err) {
            toast({ title: 'Import failed', description: String(err?.message ?? err), variant: 'destructive' });
        }
    };
    const sortedProgressions = [...progressions].sort((a, b) => {
        if (a.is_favorite && !b.is_favorite) return -1;
        if (!a.is_favorite && b.is_favorite) return 1;
        return new Date(b.created_date) - new Date(a.created_date);
    });

    return (
        <Card className="p-6 bg-gradient-to-br from-slate-900 to-slate-800 border-slate-700">
            <div className="flex items-center justify-between mb-6 gap-3 flex-wrap">
                <h3 className="text-xl font-semibold text-amber-400 flex items-center">
                    <Music4 className="w-5 h-5 mr-3" />
                    Saved Progressions ({progressions.length})
                </h3>
                <div className="flex gap-2">
                    <Button
                        onClick={handleImportClick}
                        size="sm"
                        variant="outline"
                        className="border-slate-600 text-slate-200 hover:bg-slate-700"
                    >
                        <Upload className="w-4 h-4 md:mr-2" />
                        <span className="hidden md:inline">Import</span>
                    </Button>
                    <Button
                        onClick={handleExport}
                        size="sm"
                        variant="outline"
                        disabled={progressions.length === 0}
                        className="border-slate-600 text-slate-200 hover:bg-slate-700"
                    >
                        <Download className="w-4 h-4 md:mr-2" />
                        <span className="hidden md:inline">Export</span>
                    </Button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept="application/json,.json"
                        className="hidden"
                        onChange={handleImportChange}
                    />
                </div>
            </div>

            {progressions.length === 0 ? (
                <div className="text-center py-12 text-slate-400">
                    <Music4 className="w-16 h-16 mx-auto mb-4 opacity-30" />
                    <p className="text-lg mb-2">No saved progressions yet</p>
                    <p className="text-sm">Generate and save your first chord progression to get started</p>
                </div>
            ) : (
                <div className="space-y-4 max-h-96 overflow-y-auto">
                    <AnimatePresence>
                        {sortedProgressions.map((progression, index) => (
                            <motion.div
                                key={progression.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ delay: index * 0.05 }}
                                className="p-4 rounded-lg bg-slate-800/70 border border-slate-600/50 hover:border-slate-500 transition-all duration-300"
                            >
                                <div className="flex justify-between items-start mb-3">
                                    <div className="flex-1">
                                        <div className="flex items-center gap-2 mb-1">
                                            <h4 className="font-semibold text-slate-100">{progression.name}</h4>
                                            {progression.is_favorite && (
                                                <Heart className="w-4 h-4 text-red-400 fill-current" />
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 text-sm text-slate-400">
                                            <Badge variant="outline" className="border-slate-600 text-slate-300">
                                                {progression.key} Major
                                            </Badge>
                                            <Badge variant="outline" className="border-slate-600 text-slate-300">
                                                {progression.chords.length} chords
                                            </Badge>
                                            <span>•</span>
                                            <span>{format(new Date(progression.created_date), 'MMM d, yyyy')}</span>
                                        </div>
                                    </div>
                                    <div className="flex gap-2">
                                        <Button
                                            onClick={() => onToggleFavorite(progression)}
                                            size="sm"
                                            variant="ghost"
                                            className="text-slate-400 hover:text-red-400"
                                        >
                                            <Heart className={`w-4 h-4 ${progression.is_favorite ? 'fill-current text-red-400' : ''}`} />
                                        </Button>
                                        <Button
                                            onClick={() => onPlay(progression)}
                                            size="sm"
                                            className="bg-amber-600 hover:bg-amber-700 text-slate-900"
                                        >
                                            <Play className="w-4 h-4" />
                                        </Button>
                                        <Button
                                            onClick={() => onDelete(progression.id)}
                                            size="sm"
                                            variant="ghost"
                                            className="text-slate-400 hover:text-red-400"
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </Button>
                                    </div>
                                </div>
                                
                                <div className="flex flex-wrap gap-2">
                                    {progression.chords.map((chord, chordIndex) => (
                                        <span
                                            key={chordIndex}
                                            className="px-2 py-1 bg-slate-700/50 rounded text-sm text-slate-200 font-mono"
                                        >
                                            {chord}
                                        </span>
                                    ))}
                                </div>
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>
            )}
        </Card>
    );
}