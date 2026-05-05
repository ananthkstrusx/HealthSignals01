
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Plus, X } from 'lucide-react';

interface SymptomInputSectionProps {
  symptoms: string[];
  onSymptomsChange: (symptoms: string[]) => void;
}

export const SymptomInputSection: React.FC<SymptomInputSectionProps> = ({
  symptoms,
  onSymptomsChange
}) => {
  const [currentSymptom, setCurrentSymptom] = useState('');

  const addSymptom = () => {
    if (currentSymptom.trim() && !symptoms.includes(currentSymptom.trim())) {
      onSymptomsChange([...symptoms, currentSymptom.trim()]);
      setCurrentSymptom('');
    }
  };

  const removeSymptom = (symptomToRemove: string) => {
    onSymptomsChange(symptoms.filter(symptom => symptom !== symptomToRemove));
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      addSymptom();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          placeholder="Enter a symptom (e.g., headache, fever, cough)"
          value={currentSymptom}
          onChange={(e) => setCurrentSymptom(e.target.value)}
          onKeyPress={handleKeyPress}
          className="flex-1"
        />
        <Button 
          type="button" 
          onClick={addSymptom}
          disabled={!currentSymptom.trim()}
          size="icon"
        >
          <Plus className="h-4 w-4" />
        </Button>
      </div>
      
      {symptoms.length > 0 && (
        <div className="space-y-2">
          <h4 className="text-sm font-medium">Added Symptoms:</h4>
          <div className="flex flex-wrap gap-2">
            {symptoms.map((symptom, index) => (
              <Badge key={index} variant="secondary" className="flex items-center gap-1">
                {symptom}
                <X 
                  className="h-3 w-3 cursor-pointer hover:text-red-500" 
                  onClick={() => removeSymptom(symptom)}
                />
              </Badge>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
