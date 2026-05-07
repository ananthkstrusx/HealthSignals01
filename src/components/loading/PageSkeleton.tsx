import React from 'react';

const PageSkeleton: React.FC = () => {
  return (
    <div className="w-full min-h-screen flex items-center justify-center">
      <div className="animate-pulse text-sm text-gray-500">
        Loading module...
      </div>
    </div>
  );
};

export default PageSkeleton;
