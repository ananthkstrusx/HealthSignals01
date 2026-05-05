
import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Trash2, Calendar, MapPin, User, Activity, CheckCircle, PauseCircle, List } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useTreatments } from '@/hooks/useTreatments';
import { Treatment } from '@/models/medicationTypes';

interface TreatmentsTabProps {
  userId?: string;
}

const TreatmentsTab: React.FC<TreatmentsTabProps> = ({ userId }) => {
  const { user } = useAuth();
  const { treatments, isLoading, addTreatment, updateTreatment, deleteTreatment } = useTreatments();
  const [activeSubTab, setActiveSubTab] = useState<string>('active');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-united-navy mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading treatments...</p>
        </div>
      </div>
    );
  }

  const getStatusBadge = (status: string) => {
    const variants: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
      active: 'default',
      completed: 'secondary',
      cancelled: 'destructive',
      paused: 'outline'
    };
    
    return (
      <Badge variant={variants[status] || 'outline'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    );
  };

  const getTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      physical_therapy: 'bg-united-navy/10 text-united-navy',
      surgery: 'bg-united-gold/20 text-united-navy',
      procedure: 'bg-united-navy/15 text-united-navy',
      therapy: 'bg-united-navy/10 text-united-navy',
      lifestyle: 'bg-united-gold/10 text-united-navy',
      other: 'bg-gray-100 text-gray-800'
    };
    
    return colors[type] || colors.other;
  };

  const filteredTreatments = treatments.filter(treatment => {
    if (activeSubTab === 'active') return treatment.status === 'active';
    if (activeSubTab === 'completed') return treatment.status === 'completed';
    if (activeSubTab === 'paused') return treatment.status === 'paused';
    if (activeSubTab === 'all') return true;
    return treatment.status === activeSubTab;
  });

  const filterTiles = [
    { value: 'active', label: 'Active', icon: Activity },
    { value: 'completed', label: 'Completed', icon: CheckCircle },
    { value: 'paused', label: 'Paused', icon: PauseCircle },
    { value: 'all', label: 'All', icon: List },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h2 className="text-2xl font-bold text-united-navy dark:text-white">Treatments Management</h2>
          <p className="text-muted-foreground">
            Track and manage your medical treatments, therapies, and procedures
          </p>
        </div>
        <Button className="bg-united-navy hover:bg-united-navy/90 text-white flex items-center gap-2">
          <Plus className="h-4 w-4" />
          Add Treatment
        </Button>
      </div>

      {/* UA-themed tile grid */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {filterTiles.map((tile) => {
          const isSelected = activeSubTab === tile.value;
          const Icon = tile.icon;
          return (
            <button
              key={tile.value}
              onClick={() => setActiveSubTab(tile.value)}
              className={`flex flex-col items-center justify-center gap-2 p-4 min-h-[80px] rounded-xl border-2 transition-all duration-200 font-medium ${
                isSelected
                  ? 'bg-united-navy border-united-gold text-white shadow-lg'
                  : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-united-navy dark:text-white hover:bg-united-navy/5'
              }`}
            >
              <Icon className={`h-5 w-5 ${isSelected ? 'text-white' : 'text-united-navy dark:text-white'}`} />
              <span className="text-sm">{tile.label}</span>
            </button>
          );
        })}
      </div>

      {/* Content */}
      <div className="space-y-4">
        {filteredTreatments.length === 0 ? (
          <Card>
            <CardContent className="p-8 text-center">
              <div className="text-muted-foreground">
                <Calendar className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-medium mb-2">No treatments found</h3>
                <p>Get started by adding your first treatment or therapy plan.</p>
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {filteredTreatments.map((treatment) => (
              <Card key={treatment.id} className="hover:shadow-md transition-shadow">
                <CardHeader className="pb-3">
                  <div className="flex justify-between items-start">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{treatment.treatment_name}</CardTitle>
                      <div className="flex items-center gap-2">
                        <Badge className={getTypeColor(treatment.treatment_type)}>
                          {treatment.treatment_type.replace('_', ' ').toUpperCase()}
                        </Badge>
                        {getStatusBadge(treatment.status)}
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button variant="ghost" size="sm">
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        onClick={() => deleteTreatment(treatment.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  {treatment.description && (
                    <p className="text-sm text-muted-foreground">{treatment.description}</p>
                  )}
                  
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    {treatment.provider_name && (
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Provider:</span>
                        <span>{treatment.provider_name}</span>
                      </div>
                    )}
                    
                    {treatment.location && (
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Location:</span>
                        <span>{treatment.location}</span>
                      </div>
                    )}
                    
                    {treatment.frequency && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Frequency:</span>
                        <span>{treatment.frequency}</span>
                      </div>
                    )}
                    
                    {treatment.start_date && (
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        <span className="font-medium">Start Date:</span>
                        <span>{new Date(treatment.start_date).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                  
                  {treatment.instructions && (
                    <div className="mt-3 p-3 bg-muted rounded-lg">
                      <p className="text-sm">
                        <span className="font-medium">Instructions:</span> {treatment.instructions}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default TreatmentsTab;
