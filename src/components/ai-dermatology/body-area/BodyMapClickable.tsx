
import React from 'react';
import { Badge } from '@/components/ui/badge';
import { Label } from '@/components/ui/label';
import { User, MapPin } from 'lucide-react';

interface BodyMapClickableProps {
  coordinates?: { x: number; y: number };
  onMapClick: (coordinates: { x: number; y: number }) => void;
}

export const BodyMapClickable: React.FC<BodyMapClickableProps> = ({
  coordinates,
  onMapClick
}) => {
  const handleBodyMapClick = (event: React.MouseEvent<HTMLDivElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    const x = ((event.clientX - rect.left) / rect.width) * 100;
    const y = ((event.clientY - rect.top) / rect.height) * 100;
    
    onMapClick({ x: Math.round(x), y: Math.round(y) });
  };

  return (
    <div className="space-y-2">
      <Label className="text-sm font-medium">Click on Body Map (Optional)</Label>
      <div 
        className="relative bg-gray-50 border-2 border-dashed border-gray-300 rounded-lg p-8 cursor-crosshair hover:border-blue-400 transition-colors"
        onClick={handleBodyMapClick}
      >
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <User className="h-16 w-16 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">Click anywhere to mark skin area location</p>
            {coordinates && (
              <Badge variant="outline" className="mt-2">
                <MapPin className="h-3 w-3 mr-1" />
                Position: {coordinates.x}%, {coordinates.y}%
              </Badge>
            )}
          </div>
        </div>
        {coordinates && (
          <div 
            className="absolute w-3 h-3 bg-red-500 rounded-full border-2 border-white shadow-lg transform -translate-x-1/2 -translate-y-1/2"
            style={{
              left: `${coordinates.x}%`,
              top: `${coordinates.y}%`
            }}
          />
        )}
      </div>
    </div>
  );
};
