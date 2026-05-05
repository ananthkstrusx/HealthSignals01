
import React from 'react';

interface FacePositioningGuideProps {
  faceDetected: boolean;
  isScanning: boolean;
}

export const FacePositioningGuide: React.FC<FacePositioningGuideProps> = ({
  faceDetected,
  isScanning
}) => {
  return (
    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
      {/* Blue Circle Guide - Perfect circle with equal dimensions */}
      <div 
        className={`w-64 h-64 border-4 rounded-full transition-all duration-500 ${
          faceDetected 
            ? 'border-blue-400 shadow-2xl shadow-blue-400/60' 
            : 'border-blue-600 animate-pulse shadow-lg shadow-blue-600/40'
        }`}
        style={{
          background: faceDetected 
            ? 'radial-gradient(circle, transparent 35%, rgba(59, 130, 246, 0.08) 55%, transparent 70%)'
            : 'radial-gradient(circle, transparent 35%, rgba(59, 130, 246, 0.15) 55%, transparent 70%)',
          filter: 'drop-shadow(0 0 20px rgba(59, 130, 246, 0.3))'
        }}
      />
      
      {/* Positioning Guidelines */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div className="relative w-64 h-64">
          {/* Top guide line */}
          <div className={`absolute top-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 ${
            faceDetected ? 'bg-blue-400' : 'bg-blue-600'
          } transition-colors duration-300`} />
          
          {/* Bottom guide line */}
          <div className={`absolute bottom-0 left-1/2 transform -translate-x-1/2 w-8 h-0.5 ${
            faceDetected ? 'bg-blue-400' : 'bg-blue-600'
          } transition-colors duration-300`} />
          
          {/* Side guide lines */}
          <div className={`absolute left-0 top-1/2 transform -translate-y-1/2 w-0.5 h-8 ${
            faceDetected ? 'bg-blue-400' : 'bg-blue-600'
          } transition-colors duration-300`} />
          
          <div className={`absolute right-0 top-1/2 transform -translate-y-1/2 w-0.5 h-8 ${
            faceDetected ? 'bg-blue-400' : 'bg-blue-600'
          } transition-colors duration-300`} />
        </div>
      </div>

      {/* Corner markers for precision - only when face detected */}
      {faceDetected && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="relative w-64 h-64">
            {/* Top-left corner */}
            <div className="absolute top-8 left-8 w-4 h-4 border-l-2 border-t-2 border-green-400 opacity-60"></div>
            {/* Top-right corner */}
            <div className="absolute top-8 right-8 w-4 h-4 border-r-2 border-t-2 border-green-400 opacity-60"></div>
            {/* Bottom-left corner */}
            <div className="absolute bottom-8 left-8 w-4 h-4 border-l-2 border-b-2 border-green-400 opacity-60"></div>
            {/* Bottom-right corner */}
            <div className="absolute bottom-8 right-8 w-4 h-4 border-r-2 border-b-2 border-green-400 opacity-60"></div>
          </div>
        </div>
      )}
    </div>
  );
};
