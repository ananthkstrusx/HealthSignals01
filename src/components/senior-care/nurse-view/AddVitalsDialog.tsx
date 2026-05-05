import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Activity, Plus } from 'lucide-react';
import { useNurseVitalReadings } from '@/hooks/useNurseVitalReadings';

interface AddVitalsDialogProps {
  seniorId?: string;
}

export const AddVitalsDialog: React.FC<AddVitalsDialogProps> = ({ seniorId }) => {
  const { addReading } = useNurseVitalReadings(seniorId);
  const [isOpen, setIsOpen] = useState(false);
  const [vitals, setVitals] = useState({
    blood_pressure_systolic: '',
    blood_pressure_diastolic: '',
    heart_rate: '',
    respiratory_rate: '',
    temperature: '',
    oxygen_saturation: '',
    blood_glucose: '',
    weight: '',
    notes: '',
  });

  const handleSubmit = async () => {
    if (!seniorId) return;

    const reading: any = {
      senior_id: seniorId,
      reading_date: new Date().toISOString(),
    };

    // Only include values that were entered
    if (vitals.blood_pressure_systolic) reading.blood_pressure_systolic = parseInt(vitals.blood_pressure_systolic);
    if (vitals.blood_pressure_diastolic) reading.blood_pressure_diastolic = parseInt(vitals.blood_pressure_diastolic);
    if (vitals.heart_rate) reading.heart_rate = parseInt(vitals.heart_rate);
    if (vitals.respiratory_rate) reading.respiratory_rate = parseInt(vitals.respiratory_rate);
    if (vitals.temperature) reading.temperature = parseFloat(vitals.temperature);
    if (vitals.oxygen_saturation) reading.oxygen_saturation = parseInt(vitals.oxygen_saturation);
    if (vitals.blood_glucose) reading.blood_glucose = parseInt(vitals.blood_glucose);
    if (vitals.weight) reading.weight = parseFloat(vitals.weight);
    if (vitals.notes) reading.notes = vitals.notes;

    await addReading(reading);

    setIsOpen(false);
    setVitals({
      blood_pressure_systolic: '',
      blood_pressure_diastolic: '',
      heart_rate: '',
      respiratory_rate: '',
      temperature: '',
      oxygen_saturation: '',
      blood_glucose: '',
      weight: '',
      notes: '',
    });
  };

  if (!seniorId) {
    return (
      <Button size="sm" disabled className="h-8 px-3">
        <Plus className="h-4 w-4 mr-1" />
        Add Vitals
      </Button>
    );
  }

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="h-8 px-3">
          <Plus className="h-4 w-4 mr-1" />
          Add Vitals
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Record Vital Signs
          </DialogTitle>
        </DialogHeader>
        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <Label>Blood Pressure (Systolic)</Label>
            <Input
              type="number"
              placeholder="120"
              value={vitals.blood_pressure_systolic}
              onChange={(e) => setVitals({ ...vitals, blood_pressure_systolic: e.target.value })}
            />
          </div>
          <div className="space-y-2">
            <Label>Blood Pressure (Diastolic)</Label>
            <Input
              type="number"
              placeholder="80"
              value={vitals.blood_pressure_diastolic}
              onChange={(e) => setVitals({ ...vitals, blood_pressure_diastolic: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Heart Rate (bpm)</Label>
            <Input
              type="number"
              placeholder="72"
              value={vitals.heart_rate}
              onChange={(e) => setVitals({ ...vitals, heart_rate: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Respiratory Rate (bpm)</Label>
            <Input
              type="number"
              placeholder="16"
              value={vitals.respiratory_rate}
              onChange={(e) => setVitals({ ...vitals, respiratory_rate: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Temperature (°C)</Label>
            <Input
              type="number"
              step="0.1"
              placeholder="36.5"
              value={vitals.temperature}
              onChange={(e) => setVitals({ ...vitals, temperature: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Oxygen Saturation (%)</Label>
            <Input
              type="number"
              placeholder="98"
              value={vitals.oxygen_saturation}
              onChange={(e) => setVitals({ ...vitals, oxygen_saturation: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Blood Glucose (mg/dL)</Label>
            <Input
              type="number"
              placeholder="95"
              value={vitals.blood_glucose}
              onChange={(e) => setVitals({ ...vitals, blood_glucose: e.target.value })}
            />
          </div>

          <div className="space-y-2">
            <Label>Weight (kg)</Label>
            <Input
              type="number"
              step="0.1"
              placeholder="70.5"
              value={vitals.weight}
              onChange={(e) => setVitals({ ...vitals, weight: e.target.value })}
            />
          </div>

          <div className="col-span-2 space-y-2">
            <Label>Notes</Label>
            <Textarea
              placeholder="Any additional observations or notes..."
              value={vitals.notes}
              onChange={(e) => setVitals({ ...vitals, notes: e.target.value })}
              rows={3}
            />
          </div>
        </div>

        <Button onClick={handleSubmit} className="w-full">
          Record Vitals
        </Button>
      </DialogContent>
    </Dialog>
  );
};
