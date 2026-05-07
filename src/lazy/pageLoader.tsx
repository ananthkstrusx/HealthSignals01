import React, { Suspense } from 'react';

export const withSuspense = (
  Component: React.LazyExoticComponent<any>
) => {
  return (
    <Suspense
      fallback={
        <div className="w-full h-screen flex items-center justify-center text-sm">
          Loading...
        </div>
      }
    >
      <Component />
    </Suspense>
  );
};
