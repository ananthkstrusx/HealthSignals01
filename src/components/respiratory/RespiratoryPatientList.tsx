import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Plus, Search, User, Calendar, Activity, Loader2 } from 'lucide-react';
import { useRespiratoryPatients, RespiratoryPatient } from '@/hooks/useRespiratoryPatients';
import { AddRespiratoryPatientDialog } from './AddRespiratoryPatientDialog';
import { format } from 'date-fns';

interface RespiratoryPatientListProps {
  onSelectPatient: (patient: RespiratoryPatient) => void;
  selectedPatientId?: string;
}

export const RespiratoryPatientList: React.FC<RespiratoryPatientListProps> = ({
  onSelectPatient,
  selectedPatientId
}) => {
  const { patients, isLoading } = useRespiratoryPatients();
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);

  const filteredPatients = patients.filter(patient =>
    patient.patient_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    patient.patient_id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <>
      <Card className="h-full">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2">
              <User className="h-5 w-5" />
              Patients
            </CardTitle>
            <Button size="sm" onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="h-4 w-4 mr-1" />
              Add
            </Button>
          </div>
          <div className="relative mt-2">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            </div>
          ) : filteredPatients.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <User className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No patients found</p>
              <Button 
                variant="link" 
                size="sm" 
                onClick={() => setIsAddDialogOpen(true)}
                className="mt-2"
              >
                Add your first patient
              </Button>
            </div>
          ) : (
            <ScrollArea className="h-[400px]">
              <div className="space-y-1 p-2">
                {filteredPatients.map((patient) => (
                  <button
                    key={patient.id}
                    onClick={() => onSelectPatient(patient)}
                    className={`w-full text-left p-3 rounded-lg transition-colors ${
                      selectedPatientId === patient.id
                        ? 'bg-primary/10 border border-primary/20'
                        : 'hover:bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <p className="font-medium truncate">{patient.patient_name}</p>
                        <p className="text-xs text-muted-foreground">ID: {patient.patient_id}</p>
                        {patient.date_of_birth && (
                          <div className="flex items-center gap-1 mt-1 text-xs text-muted-foreground">
                            <Calendar className="h-3 w-3" />
                            {format(new Date(patient.date_of_birth), 'MMM d, yyyy')}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col gap-1 items-end">
                        {patient.respiratory_conditions && patient.respiratory_conditions.length > 0 && (
                          <Badge variant="outline" className="text-xs">
                            <Activity className="h-3 w-3 mr-1" />
                            {patient.respiratory_conditions.length}
                          </Badge>
                        )}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>

      <AddRespiratoryPatientDialog 
        open={isAddDialogOpen} 
        onOpenChange={setIsAddDialogOpen} 
      />
    </>
  );
};
