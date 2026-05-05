
import React, { useState } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { useLifestyleData } from '@/hooks/useLifestyleData';
import { useAuth } from '@/contexts/AuthContext';
import { Loader2 } from 'lucide-react';
import PhysicalActivitySection from './sections/PhysicalActivitySection';
import NutritionSection from './sections/NutritionSection';
import SleepSection from './sections/SleepSection';
import StressSection from './sections/StressSection';
import SubstanceUseSection from './sections/SubstanceUseSection';

interface LifestyleTabProps {
  userId: string;
}

const LifestyleTab: React.FC<LifestyleTabProps> = ({ userId }) => {
  const { isLoading, refreshData, ...lifestyleData } = useLifestyleData();
  const [activeTab, setActiveTab] = useState('physical-activity');

  if (isLoading) {
    return (
      <div className="flex justify-center items-center h-64">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
        <span className="ml-2">Loading lifestyle data...</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid grid-cols-5 mb-4">
          <TabsTrigger value="physical-activity">Physical Activity</TabsTrigger>
          <TabsTrigger value="nutrition">Nutrition</TabsTrigger>
          <TabsTrigger value="sleep">Sleep</TabsTrigger>
          <TabsTrigger value="stress">Stress</TabsTrigger>
          <TabsTrigger value="substance-use">Substance Use</TabsTrigger>
        </TabsList>
        
        <Card>
          <CardContent className="pt-6">
            <TabsContent value="physical-activity">
              <PhysicalActivitySection 
                activities={lifestyleData.physicalActivities} 
                addActivity={lifestyleData.addPhysicalActivity}
                updateActivity={lifestyleData.updatePhysicalActivity}
                deleteActivity={lifestyleData.deletePhysicalActivity}
              />
            </TabsContent>
            
            <TabsContent value="nutrition">
              <NutritionSection 
                entries={lifestyleData.nutritionEntries} 
                addEntry={lifestyleData.addNutritionEntry}
              />
            </TabsContent>
            
            <TabsContent value="sleep">
              <SleepSection 
                entries={lifestyleData.sleepEntries} 
                addEntry={lifestyleData.addSleepEntry}
              />
            </TabsContent>
            
            <TabsContent value="stress">
              <StressSection 
                entries={lifestyleData.stressEntries} 
                addEntry={lifestyleData.addStressEntry}
              />
            </TabsContent>
            
            <TabsContent value="substance-use">
              <SubstanceUseSection 
                entries={lifestyleData.substanceUseEntries} 
                addEntry={lifestyleData.addSubstanceUseEntry}
              />
            </TabsContent>
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
};

export default LifestyleTab;
