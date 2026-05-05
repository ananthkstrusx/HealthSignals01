
import React, { useRef, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Edit3, RotateCcw, Save, Play } from 'lucide-react';

interface ImageAnnotationViewerProps {
  imageUrl: string;
  onAnalyze: () => void;
  onBack: () => void;
  isAnalyzing: boolean;
}

export const ImageAnnotationViewer: React.FC<ImageAnnotationViewerProps> = ({
  imageUrl,
  onAnalyze,
  onBack,
  isAnalyzing
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isAnnotationMode, setIsAnnotationMode] = useState(false);
  const [lastPoint, setLastPoint] = useState<{ x: number; y: number } | null>(null);
  const [originalImageData, setOriginalImageData] = useState<ImageData | null>(null);

  useEffect(() => {
    if (canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext('2d');
      const img = new Image();
      
      img.onload = () => {
        // Set canvas size to match image aspect ratio
        const maxWidth = 600;
        const aspectRatio = img.height / img.width;
        canvas.width = Math.min(img.width, maxWidth);
        canvas.height = canvas.width * aspectRatio;
        
        // Draw the image
        ctx?.drawImage(img, 0, 0, canvas.width, canvas.height);
        
        // Store original image data for clearing annotations
        if (ctx) {
          setOriginalImageData(ctx.getImageData(0, 0, canvas.width, canvas.height));
        }
      };
      
      img.src = imageUrl;
    }
  }, [imageUrl]);

  const getCanvasCoordinates = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY
    };
  };

  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isAnnotationMode) return;
    
    setIsDrawing(true);
    const coords = getCanvasCoordinates(e);
    setLastPoint(coords);
    
    const ctx = canvasRef.current?.getContext('2d');
    if (ctx) {
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(coords.x, coords.y);
    }
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing || !isAnnotationMode || !lastPoint) return;
    
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    const coords = getCanvasCoordinates(e);
    
    if (ctx) {
      ctx.lineTo(coords.x, coords.y);
      ctx.stroke();
      setLastPoint(coords);
    }
  };

  const stopDrawing = () => {
    if (!isAnnotationMode) return;
    setIsDrawing(false);
    setLastPoint(null);
    const ctx = canvasRef.current?.getContext('2d');
    ctx?.beginPath();
  };

  const clearAnnotations = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    
    if (ctx && originalImageData) {
      ctx.putImageData(originalImageData, 0, 0);
    }
  };

  const toggleAnnotationMode = () => {
    setIsAnnotationMode(!isAnnotationMode);
    if (isDrawing) {
      stopDrawing();
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Image Review & Annotation</span>
          <div className="flex gap-2">
            <Badge variant={isAnnotationMode ? "default" : "secondary"}>
              {isAnnotationMode ? "Annotation Mode" : "View Mode"}
            </Badge>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Image Display */}
        <div className="flex justify-center">
          <div className="relative border rounded-lg overflow-hidden shadow-lg">
            <canvas
              ref={canvasRef}
              className={`max-w-full ${isAnnotationMode ? 'cursor-crosshair' : 'cursor-default'}`}
              onMouseDown={startDrawing}
              onMouseMove={draw}
              onMouseUp={stopDrawing}
              onMouseLeave={stopDrawing}
            />
          </div>
        </div>

        {/* Annotation Controls */}
        <div className="flex flex-wrap gap-2 justify-center">
          <Button
            variant={isAnnotationMode ? "default" : "outline"}
            size="sm"
            onClick={toggleAnnotationMode}
          >
            <Edit3 className="w-4 h-4 mr-2" />
            {isAnnotationMode ? "Exit Annotation" : "Annotate"}
          </Button>
          
          <Button
            variant="outline"
            size="sm"
            onClick={clearAnnotations}
            disabled={!isAnnotationMode}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Clear
          </Button>
        </div>

        <Separator />

        {/* Action Buttons */}
        <div className="flex gap-3 justify-center">
          <Button variant="outline" onClick={onBack}>
            Back to Upload
          </Button>
          
          <Button 
            onClick={onAnalyze} 
            disabled={isAnalyzing}
            className="flex items-center gap-2"
          >
            <Play className="w-4 h-4" />
            {isAnalyzing ? "Analyzing..." : "Proceed with Analysis"}
          </Button>
        </div>

        {/* Instructions */}
        <div className="bg-muted/50 p-3 rounded-lg border border-border">
          <p className="text-sm text-muted-foreground">
            <strong className="text-foreground">Instructions:</strong> Click "Annotate" to enable drawing mode, then click and drag on the image to highlight areas of interest. 
            Use "Clear" to remove annotations. When ready, click "Proceed with Analysis" to start the AI analysis.
          </p>
        </div>
      </CardContent>
    </Card>
  );
};
