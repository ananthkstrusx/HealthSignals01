
import React from 'react';

export const LoadingState: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="animate-pulse">
        <div className="h-8 bg-united-blue-muted/40 rounded w-1/4 mb-4"></div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-64 bg-united-blue-muted/30 rounded border border-united-blue-light/20"></div>
          ))}
        </div>
      </div>
    </div>
  );
};
