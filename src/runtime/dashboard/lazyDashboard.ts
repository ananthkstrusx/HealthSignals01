import React, { Suspense } from 'react';

export const lazyDashboard = (
  Component: React.LazyExoticComponent<any>
) => {
  return (
    <Suspense fallback={<div>Loading dashboard...</div>}>
      <Component />
    </Suspense>
  );
};
