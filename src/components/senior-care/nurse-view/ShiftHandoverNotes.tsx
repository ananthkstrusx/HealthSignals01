import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { ClipboardList, Send, History, Clock } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { useNurseShiftHandovers } from '@/hooks/useNurseShiftHandovers';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format } from 'date-fns';

export const ShiftHandoverNotes: React.FC = () => {
  const { handovers, loading, addHandover, getNurseList } = useNurseShiftHandovers();
  const [newNote, setNewNote] = useState('');
  const [showHistory, setShowHistory] = useState(false);
  const [shiftType, setShiftType] = useState<'morning' | 'afternoon' | 'evening' | 'night'>('morning');
  const [handoverToId, setHandoverToId] = useState('');
  const [handoverToName, setHandoverToName] = useState('');
  const [nurseList, setNurseList] = useState<{ id: string; name: string }[]>([]);

  useEffect(() => {
    const loadNurses = async () => {
      const nurses = await getNurseList();
      setNurseList(nurses);
    };
    loadNurses();
  }, []);

  const handleSubmit = async () => {
    if (!newNote.trim()) return;

    await addHandover({
      shift_type: shiftType,
      handed_over_to: handoverToId || undefined,
      handed_over_to_name: handoverToName || undefined,
      handover_notes: newNote,
      highlights: [],
      shift_date: format(new Date(), 'yyyy-MM-dd'),
    });

    setNewNote('');
    setHandoverToId('');
    setHandoverToName('');
  };

  return (
    <Card className="border-cyan-200 dark:border-cyan-800">
      <CardHeader className="pb-3 md:pb-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ClipboardList className="h-4 w-4 md:h-5 md:w-5 text-cyan-600 dark:text-cyan-400 flex-shrink-0" />
            <CardTitle className="text-base md:text-lg truncate">Shift Handover</CardTitle>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setShowHistory(!showHistory)}
            className="h-7 px-2 md:h-8 md:px-3 flex-shrink-0"
          >
            <History className="h-3 w-3 md:h-4 md:w-4" />
            <span className="hidden sm:inline ml-1 text-xs md:text-sm">
              {showHistory ? 'Hide' : 'History'}
            </span>
          </Button>
        </div>
        <p className="text-xs md:text-sm text-muted-foreground mt-1">
          Document important information for the next shift
        </p>
      </CardHeader>
      <CardContent className="space-y-3 md:space-y-4">
        {/* New Note Entry */}
        <div className="space-y-2 md:space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label className="text-sm">Shift Type</Label>
              <Select value={shiftType} onValueChange={(value: any) => setShiftType(value)}>
                <SelectTrigger className="text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="morning">Morning</SelectItem>
                  <SelectItem value="afternoon">Afternoon</SelectItem>
                  <SelectItem value="evening">Evening</SelectItem>
                  <SelectItem value="night">Night</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label className="text-sm">Handover To</Label>
              <Select 
                value={handoverToId} 
                onValueChange={(value) => {
                  setHandoverToId(value);
                  const nurse = nurseList.find(n => n.id === value);
                  setHandoverToName(nurse?.name || '');
                }}
              >
                <SelectTrigger className="text-sm">
                  <SelectValue placeholder="Select nurse..." />
                </SelectTrigger>
                <SelectContent>
                  {nurseList.map((nurse) => (
                    <SelectItem key={nurse.id} value={nurse.id}>
                      {nurse.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <label className="text-sm md:text-base font-medium text-slate-700 dark:text-slate-300">
            Current Shift Notes
          </label>
          <Textarea
            placeholder="Document key observations, patient status changes, medications administered, incidents, and any concerns for the next shift..."
            value={newNote}
            onChange={(e) => setNewNote(e.target.value)}
            className="min-h-[100px] md:min-h-[120px] resize-none text-sm md:text-base"
          />
          <Button 
            className="w-full sm:w-auto h-8 md:h-9 text-xs md:text-sm"
            onClick={handleSubmit}
            disabled={!newNote.trim()}
          >
            <Send className="h-3 w-3 md:h-4 md:w-4 mr-1.5 md:mr-2" />
            Submit Handover
          </Button>
        </div>

        {/* Previous Handovers */}
        {showHistory && (
          <div className="space-y-2 md:space-y-3 pt-2 md:pt-3 border-t">
            <h3 className="text-sm md:text-base font-medium text-slate-700 dark:text-slate-300">
              Recent Handovers
            </h3>
            <ScrollArea className="h-[200px] md:h-[250px] pr-2 md:pr-4">
              {loading ? (
                <p className="text-sm text-muted-foreground text-center py-4">Loading handovers...</p>
              ) : handovers.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No handovers recorded</p>
              ) : (
                <div className="space-y-2 md:space-y-3">
                  {handovers.map((handover) => (
                    <div
                      key={handover.id}
                      className="p-2 md:p-3 rounded-lg bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 space-y-2"
                    >
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-semibold text-sm md:text-base text-slate-800 dark:text-slate-200 capitalize">
                            {handover.shift_type} Shift
                          </p>
                          <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 truncate">
                            From: {handover.handed_over_by_name}
                          </p>
                          {handover.handed_over_to_name && (
                            <p className="text-xs md:text-sm text-slate-600 dark:text-slate-400 truncate">
                              To: {handover.handed_over_to_name}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-xs text-slate-500 flex-shrink-0">
                          <Clock className="h-3 w-3" />
                          <span>{format(new Date(handover.handover_time), 'MMM d, h:mm a')}</span>
                        </div>
                      </div>
                      <p className="text-xs md:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                        {handover.handover_notes}
                      </p>
                      {handover.highlights && handover.highlights.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 md:gap-2">
                          {handover.highlights.map((highlight, idx) => (
                            <Badge
                              key={idx}
                              variant="secondary"
                              className="text-xs bg-cyan-100 text-cyan-700 dark:bg-cyan-900 dark:text-cyan-300"
                            >
                              {highlight}
                            </Badge>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </ScrollArea>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
