
import React, { memo } from 'react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';
import { Pill, CalendarClock } from 'lucide-react';

const MedicationAdherenceDashboard = () => {
  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex items-center gap-2">
          <Pill className="h-5 w-5 text-primary" />
          <CardTitle>Medication Adherence</CardTitle>
        </div>
        <CardDescription>
          Track medications and improve adherence to treatment plans
        </CardDescription>
      </CardHeader>
      <CardContent className="py-10 text-center">
        <div className="max-w-md mx-auto">
          <CalendarClock className="h-12 w-12 mx-auto text-primary mb-4" />
          <h3 className="text-lg font-medium mb-2">Integrated with Medications</h3>
          <p className="text-muted-foreground mb-6">
            This feature is available through the medications page where you can:
          </p>
          <ul className="list-disc text-left max-w-xs mx-auto space-y-2 text-muted-foreground">
            <li>Set up medication schedules and reminders</li>
            <li>Track adherence and medication effectiveness</li>
            <li>Receive smart reminders based on your routine</li>
            <li>Get refill notifications before you run out</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
};

export default MedicationAdherenceDashboard;
