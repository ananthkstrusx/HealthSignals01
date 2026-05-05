import React, { useEffect, useRef, useState } from 'react';

interface ECGWaveformProps {
  isActive: boolean;
}

export const ECGWaveform: React.FC<ECGWaveformProps> = ({ isActive }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>();
  const [dataPoints, setDataPoints] = useState<number[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // ECG pattern data - realistic ECG wave points
  const ecgPattern = [
    50, 50, 50, 52, 45, 40, 60, 20, 80, 50, 50, 50, 52, 50, 48, 50,
    50, 50, 50, 52, 45, 40, 60, 20, 80, 50, 50, 50, 52, 50, 48, 50,
    50, 50, 50, 52, 45, 40, 60, 20, 80, 50, 50, 50, 52, 50, 48, 50
  ];
  
  useEffect(() => {
    if (!isActive) {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
      setDataPoints([]);
      setCurrentIndex(0);
      return;
    }

    const animate = () => {
      setCurrentIndex(prevIndex => {
        const newIndex = (prevIndex + 1) % ecgPattern.length;
        
        setDataPoints(prevPoints => {
          const newPoints = [...prevPoints, ecgPattern[newIndex]];
          // Keep only last 100 points for smooth scrolling effect
          return newPoints.length > 100 ? newPoints.slice(-100) : newPoints;
        });
        
        return newIndex;
      });
      
      // Adjust speed - lower timeout = faster animation
      setTimeout(() => {
        if (isActive) {
          animationRef.current = requestAnimationFrame(animate);
        }
      }, 50); // 50ms = ~20 FPS for smooth but not too fast animation
    };
    
    animationRef.current = requestAnimationFrame(animate);
    
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [isActive]);
  
  // Draw the waveform whenever dataPoints change
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    if (dataPoints.length < 2) return;
    
    // Set line style
    ctx.strokeStyle = '#10B981'; // Green color
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    
    // Draw the waveform
    ctx.beginPath();
    
    const pointSpacing = canvas.width / Math.max(dataPoints.length - 1, 1);
    
    dataPoints.forEach((y, index) => {
      const x = index * pointSpacing;
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    
    ctx.stroke();
    
    // Add a slight glow effect
    ctx.shadowColor = '#10B981';
    ctx.shadowBlur = 3;
    ctx.stroke();
    ctx.shadowBlur = 0;
    
  }, [dataPoints]);
  
  return (
    <div className="relative bg-black/5 rounded-lg overflow-hidden border">
      <canvas 
        ref={canvasRef} 
        width={320} 
        height={100} 
        className="w-full h-full"
      />
      {/* Grid lines for ECG look */}
      <div className="absolute inset-0 pointer-events-none">
        <div className="w-full h-full grid grid-cols-8 opacity-20">
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} className="border-r border-gray-300 h-full last:border-0" />
          ))}
        </div>
        <div className="absolute inset-0 grid grid-rows-4 opacity-20">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="border-b border-gray-300 w-full last:border-0" />
          ))}
        </div>
      </div>
      
      {/* Heart rate indicator */}
      {isActive && (
        <div className="absolute top-2 right-2 flex items-center gap-1 text-xs text-green-600 font-semibold">
          <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          LIVE
        </div>
      )}
    </div>
  );
};
