import React, { useState } from 'react';
import { Plus, Search, User, Calendar, AlertCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { useNavigate } from 'react-router-dom';
import { AddPatientDialog } from './AddPatientDialog';
import { useWoundPatients } from '@/hooks/useWoundPatients';

export const WoundPatientList: React.FC = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddDialog, setShowAddDialog] = useState(false);
  const { patients, isLoading, refetch } = useWoundPatients();

  const filteredPatients = patients.filter(p =>
    p.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (p.mrn && p.mrn.toLowerCase().includes(searchTerm.toLowerCase()))
  );

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'high': return 'destructive';
      case 'medium': return 'default';
      case 'low': return 'secondary';
      default: return 'outline';
    }
  };

  const handlePatientAdded = () => {
    setShowAddDialog(false);
    refetch();
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <>
      <div className="space-y-4">
        {/* Search and Add */}
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search patients by name or MRN..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10"
            />
          </div>
          <Button onClick={() => setShowAddDialog(true)} className="gap-2 whitespace-nowrap">
            <Plus className="h-4 w-4" />
            Add Patient
          </Button>
        </div>

        {/* Patient Cards */}
        <div className="grid gap-3 sm:gap-4">
          {filteredPatients.map((patient) => (
            <Card 
              key={patient.id}
              className="cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => navigate(`/wound-management/patient/${patient.id}`)}
            >
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex-shrink-0 w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <User className="h-5 w-5 text-primary" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <CardTitle className="text-base truncate">
                        {patient.full_name}
                      </CardTitle>
                      <p className="text-sm text-muted-foreground">
                        {patient.age ? `${patient.age}y` : '—'} • {patient.sex || '—'} • {patient.mrn || 'No MRN'}
                      </p>
                    </div>
                  </div>
                  <Badge variant={getRiskColor(patient.riskLevel || 'low') as any}>
                    {patient.riskLevel || 'low'}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <Calendar className="h-4 w-4" />
                    <span>Last visit: {patient.lastSession || 'Never'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 text-primary" />
                    <span className="font-medium">{patient.activeWounds || 0} active</span>
                  </div>
                </div>
                {patient.comorbidities && Object.keys(patient.comorbidities).some(k => patient.comorbidities[k]) && (
                  <div className="flex flex-wrap gap-1.5">
                    {patient.comorbidities.diabetes && (
                      <Badge variant="outline" className="text-xs">Diabetes</Badge>
                    )}
                    {patient.comorbidities.pad && (
                      <Badge variant="outline" className="text-xs">PAD</Badge>
                    )}
                    {patient.comorbidities.neuropathy && (
                      <Badge variant="outline" className="text-xs">Neuropathy</Badge>
                    )}
                    {patient.comorbidities.immunocompromised && (
                      <Badge variant="outline" className="text-xs">Immunocompromised</Badge>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>

        {filteredPatients.length === 0 && (
          <Card>
            <CardContent className="py-8 text-center">
              <User className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">
                {searchTerm ? 'No patients found matching your search' : 'No patients yet'}
              </p>
              <Button 
                onClick={() => setShowAddDialog(true)} 
                className="mt-4"
                variant="outline"
              >
                Add Your First Patient
              </Button>
            </CardContent>
          </Card>
        )}
      </div>

      <AddPatientDialog 
        open={showAddDialog} 
        onOpenChange={setShowAddDialog}
        onPatientAdded={handlePatientAdded}
      />
    </>
  );
};
