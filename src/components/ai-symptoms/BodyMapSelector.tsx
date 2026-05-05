
import React from 'react';
import { Button } from '@/components/ui/button';

interface BodyMapSelectorProps {
  onChange: (value: string) => void;
  value: string;
}

const bodyParts = [
  { id: 'head', label: 'Head' },
  { id: 'chest', label: 'Chest' },
  { id: 'abdomen', label: 'Abdomen' },
  { id: 'back', label: 'Back' },
  { id: 'arms', label: 'Arms' },
  { id: 'legs', label: 'Legs' },
  { id: 'skin', label: 'Skin' },
  { id: 'joints', label: 'Joints' },
  { id: 'general', label: 'General (Whole Body)' }
];

const BodyMapSelector: React.FC<BodyMapSelectorProps> = ({ onChange, value }) => {
  return (
    <div className="grid grid-cols-3 gap-2">
      {bodyParts.map((part) => (
        <Button
          key={part.id}
          type="button"
          variant={value === part.id ? 'default' : 'outline'}
          className="h-auto py-2"
          onClick={() => onChange(part.id)}
        >
          {part.label}
        </Button>
      ))}
    </div>
  );
};

export default BodyMapSelector;
