import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { FileText, Download, Search, Calendar, Lock } from 'lucide-react';
import { toast } from 'sonner';

interface MedicalRecord {
  id: number;
  type: 'lab' | 'imaging' | 'prescription' | 'visit' | 'diagnosis';
  title: string;
  date: string;
  provider: string;
  summary: string;
  encrypted: boolean;
}

export function MedicalRecordsViewer() {
  const [searchTerm, setSearchTerm] = useState('');
  const [records, setRecords] = useState<MedicalRecord[]>([
    {
      id: 1,
      type: 'lab',
      title: 'Complete Blood Count',
      date: '2025-01-15',
      provider: 'City Medical Lab',
      summary: 'All values within normal range',
      encrypted: true,
    },
    {
      id: 2,
      type: 'visit',
      title: 'Annual Physical Examination',
      date: '2025-01-10',
      provider: 'Dr. Smith',
      summary: 'General health assessment, vitals stable',
      encrypted: true,
    },
    {
      id: 3,
      type: 'prescription',
      title: 'Blood Pressure Medication',
      date: '2025-01-08',
      provider: 'Dr. Smith',
      summary: 'Lisinopril 10mg, once daily',
      encrypted: true,
    },
    {
      id: 4,
      type: 'imaging',
      title: 'Chest X-Ray',
      date: '2024-12-20',
      provider: 'Radiology Center',
      summary: 'Clear lungs, no abnormalities detected',
      encrypted: true,
    },
  ]);

  const getRecordIcon = (type: string) => {
    return <FileText className="h-5 w-5" />;
  };

  const getRecordColor = (type: string) => {
    switch (type) {
      case 'lab': return 'bg-blue-500';
      case 'imaging': return 'bg-purple-500';
      case 'prescription': return 'bg-green-500';
      case 'visit': return 'bg-orange-500';
      case 'diagnosis': return 'bg-red-500';
      default: return 'bg-gray-500';
    }
  };

  const handleExportRecord = (id: number) => {
    toast.success('Exporting encrypted PDF...');
  };

  const handleViewRecord = (id: number) => {
    toast.info('Opening record viewer...');
  };

  const filteredRecords = records.filter(record =>
    record.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    record.provider.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Search Bar */}
      <Card>
        <CardHeader>
          <CardTitle>Search Medical Records</CardTitle>
          <CardDescription>HIPAA/GDPR compliant encrypted storage</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by record name or provider..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" className="gap-2">
              <Calendar className="h-4 w-4" />
              Filter by Date
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Record Count */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {['All', 'Labs', 'Imaging', 'Prescriptions', 'Visits'].map((cat, idx) => (
          <Card key={idx}>
            <CardContent className="pt-6">
              <div className="text-center">
                <div className="text-3xl font-bold text-primary">
                  {cat === 'All' ? records.length : records.filter(r => r.type === cat.toLowerCase().slice(0, -1)).length}
                </div>
                <p className="text-sm text-muted-foreground mt-1">{cat}</p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Records Timeline */}
      <Card>
        <CardHeader>
          <CardTitle>Medical History Timeline</CardTitle>
          <CardDescription>Chronological view of all medical records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {filteredRecords.map((record) => (
              <div
                key={record.id}
                className="relative overflow-hidden border rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className={`absolute left-0 top-0 w-1 h-full ${getRecordColor(record.type)}`} />
                <div className="pl-4 space-y-3">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-2 rounded-lg ${getRecordColor(record.type)} bg-opacity-10`}>
                        {getRecordIcon(record.type)}
                      </div>
                      <div>
                        <p className="font-semibold">{record.title}</p>
                        <p className="text-sm text-muted-foreground">{record.provider}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {record.encrypted && (
                        <Lock className="h-4 w-4 text-green-500" />
                      )}
                      <Badge variant="outline">{record.type}</Badge>
                    </div>
                  </div>
                  <p className="text-sm">{record.summary}</p>
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-sm text-muted-foreground">
                      {new Date(record.date).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                    </span>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewRecord(record.id)}
                      >
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        onClick={() => handleExportRecord(record.id)}
                      >
                        <Download className="h-3 w-3" />
                        Export
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
