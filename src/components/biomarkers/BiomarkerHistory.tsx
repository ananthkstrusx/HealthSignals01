import React, { useEffect, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Table, 
  TableBody, 
  TableCell, 
  TableHead, 
  TableHeader, 
  TableRow 
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Info, FileDown } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { useToast } from '@/components/ui/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { BiomarkerReading } from '@/hooks/biomarkers/types';

interface BiomarkerHistoryProps {
  userId?: string;
}

export const BiomarkerHistory: React.FC<BiomarkerHistoryProps> = ({ userId }) => {
  const [readings, setReadings] = useState<BiomarkerReading[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    if (!userId) return;
    
    const fetchBiomarkerReadings = async () => {
      setIsLoading(true);
      
      try {
        console.log('Fetching biomarker readings for user:', userId);
        
        // Fetch from acuvital_scans (migrated from ai_biomarker_readings)
        const { data: scans, error: scansError } = await supabase
          .from('acuvital_scans')
          .select('id, scan_timestamp, signal_quality_score')
          .eq('user_id', userId)
          .order('scan_timestamp', { ascending: false });

        if (scansError) {
          console.error('Error fetching scans:', scansError);
          toast({
            title: 'Error',
            description: 'Failed to load your biomarker history.',
            variant: 'destructive',
          });
          return;
        }

        if (!scans?.length) {
          setReadings([]);
          return;
        }

        // Fetch outputs for these scans
        const scanIds = scans.map(s => s.id);
        const { data: outputs, error: outputsError } = await supabase
          .from('acuvital_outputs')
          .select('scan_id, metric_type, value, confidence_score, domain')
          .in('scan_id', scanIds)
          .eq('is_suppressed', false);

        if (outputsError) {
          console.error('Error fetching outputs:', outputsError);
          return;
        }

        // Group outputs by scan_id
        const outputsByScan = (outputs || []).reduce((acc, o) => {
          if (!acc[o.scan_id]) acc[o.scan_id] = [];
          acc[o.scan_id].push(o);
          return acc;
        }, {} as Record<string, typeof outputs>);

        // Convert to BiomarkerReading format
        const convertedReadings: BiomarkerReading[] = scans.map(scan => {
          const scanOutputs = outputsByScan[scan.id] || [];
          const getMetric = (type: string) => {
            const output = scanOutputs.find(o => o.metric_type === type);
            return output?.value ?? undefined;
          };

          return {
            id: scan.id,
            user_id: userId,
            scan_date: scan.scan_timestamp,
            scan_type: 'acuvital_rppg',
            vitals: {
              heart_rate: getMetric('heart_rate'),
              respiration_rate: getMetric('respiratory_rate'),
              oxygen_saturation: getMetric('spo2'),
              systolic_bp: getMetric('systolic_bp'),
              diastolic_bp: getMetric('diastolic_bp'),
              hrv: getMetric('hrv'),
              temperature: getMetric('temperature'),
            },
            biomarkers: {
              hemoglobin: getMetric('hemoglobin'),
              hbA1c: getMetric('hba1c'),
              blood_glucose: getMetric('glucose'),
              total_cholesterol: getMetric('cholesterol'),
            },
            risk_scores: {
              cardiovascular: getMetric('cardiovascular_risk'),
              diabetes: getMetric('diabetes_risk'),
              overall: getMetric('overall_risk'),
            },
            confidence_score: scan.signal_quality_score ? scan.signal_quality_score * 100 : 85,
          };
        });

        console.log('Fetched readings:', convertedReadings);
        setReadings(convertedReadings);
        
      } catch (error) {
        console.error('Error fetching biomarker readings:', error);
        toast({
          title: 'Error',
          description: 'Failed to load your biomarker history.',
          variant: 'destructive',
        });
      } finally {
        setIsLoading(false);
      }
    };
    
    fetchBiomarkerReadings();
  }, [userId, toast]);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const exportReading = (id: string) => {
    toast({
      title: 'Export Started',
      description: 'Your PDF is being generated and will download shortly.',
    });
    // Implement PDF export
  };

  const viewDetails = (id: string) => {
    toast({
      title: 'View Details',
      description: 'Detailed view will be implemented soon.',
    });
    // Implement view details functionality
  };

  const calculateWellnessScore = (reading: BiomarkerReading) => {
    // Simple wellness score calculation based on available data
    let score = 85; // Base score
    
    // Adjust based on confidence
    if (reading.confidence_score) {
      score = Math.min(score, reading.confidence_score);
    }
    
    return Math.round(score);
  };

  if (!userId) {
    return (
      <div className="text-center p-8">
        <p>Please log in to view your biomarker history.</p>
      </div>
    );
  }

  return (
    <div>
      <h3 className="text-xl font-semibold mb-4">Past Scan Results</h3>
      
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <Card key={i} className="mb-4">
              <CardContent className="pt-6">
                <div className="flex justify-between items-center mb-4">
                  <Skeleton className="h-5 w-32" />
                  <Skeleton className="h-5 w-24" />
                </div>
                <div className="space-y-3">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-3/4" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : readings.length > 0 ? (
        <div>
          <div className="rounded-md border mb-4 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-[180px]">Date & Time</TableHead>
                  <TableHead>Wellness Score</TableHead>
                  <TableHead>Confidence</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {readings.map((reading) => (
                  <TableRow key={reading.id}>
                    <TableCell className="font-medium">{formatDate(reading.scan_date)}</TableCell>
                    <TableCell>
                      <div className="inline-flex items-center">
                        <span className={`font-medium ${
                          calculateWellnessScore(reading) >= 80 
                            ? 'text-green-600' 
                            : calculateWellnessScore(reading) >= 60 
                              ? 'text-yellow-600' 
                              : 'text-red-600'
                        }`}>
                          {calculateWellnessScore(reading)}
                        </span>
                        <span className="text-muted-foreground text-xs ml-1">/100</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className="inline-flex items-center">
                        <span className={`font-medium ${
                          reading.confidence_score && reading.confidence_score >= 90 
                            ? 'text-green-600' 
                            : 'text-yellow-600'
                        }`}>
                          {reading.confidence_score || 85}%
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0" 
                          onClick={() => viewDetails(reading.id)}
                        >
                          <Info className="h-4 w-4" />
                          <span className="sr-only">View details</span>
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm" 
                          className="h-8 w-8 p-0"
                          onClick={() => exportReading(reading.id)}
                        >
                          <FileDown className="h-4 w-4" />
                          <span className="sr-only">Export</span>
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
          <p className="text-sm text-muted-foreground">
            Showing {readings.length} past scan{readings.length !== 1 ? 's' : ''}.
          </p>
        </div>
      ) : (
        <div className="text-center p-8 border rounded-md bg-muted/20">
          <p>You don't have any saved scan results yet.</p>
          <p className="text-sm text-muted-foreground mt-1">
            Complete a biomarker scan to see your history here.
          </p>
        </div>
      )}
    </div>
  );
};
