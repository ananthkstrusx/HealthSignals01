
import React, { useState, useEffect } from 'react';
import { ScrollArea } from "@/components/ui/scroll-area";
import { format } from 'date-fns';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { useClinicalData } from '@/hooks/useClinicalData';

interface EncounterHistoryProps {
  encounterId: string;
  isOpen: boolean;
  onClose: () => void;
}

interface HistoryItem {
  id: string;
  encounter_id: string;
  provider_name: string;
  encounter_type: string;
  encounter_date: string;
  location: string | null;
  reason: string;
  summary: string | null;
  changed_at: string;
  change_type: string;
}

const EncounterHistory: React.FC<EncounterHistoryProps> = ({ 
  encounterId,
  isOpen, 
  onClose 
}) => {
  const { fetchEncounterHistory } = useClinicalData();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (isOpen && encounterId) {
      setLoading(true);
      fetchEncounterHistory(encounterId)
        .then(data => {
          setHistory(data as HistoryItem[]);
          setLoading(false);
        });
    }
  }, [isOpen, encounterId, fetchEncounterHistory]);

  const getChangeTypeBadge = (changeType: string) => {
    switch(changeType) {
      case 'INSERT':
        return <Badge className="bg-united-navy text-white">Created</Badge>;
      case 'UPDATE':
        return <Badge className="bg-united-gold text-united-navy">Updated</Badge>;
      case 'DELETE':
        return <Badge className="bg-red-500">Deleted</Badge>;
      default:
        return <Badge>{changeType}</Badge>;
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle>Encounter History</DialogTitle>
          <DialogDescription>
            View the change history for this encounter
          </DialogDescription>
        </DialogHeader>
        
        {loading ? (
          <div className="py-4 text-center">Loading history...</div>
        ) : history.length === 0 ? (
          <div className="py-4 text-center">No history available for this encounter.</div>
        ) : (
          <ScrollArea className="max-h-[60vh]">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Change</TableHead>
                  <TableHead>Provider</TableHead>
                  <TableHead>Type</TableHead>
                  <TableHead>Reason</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">
                      {format(new Date(item.changed_at), 'yyyy-MM-dd HH:mm')}
                    </TableCell>
                    <TableCell>{getChangeTypeBadge(item.change_type)}</TableCell>
                    <TableCell>{item.provider_name}</TableCell>
                    <TableCell>{item.encounter_type}</TableCell>
                    <TableCell className="truncate max-w-[200px]">{item.reason}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default EncounterHistory;
