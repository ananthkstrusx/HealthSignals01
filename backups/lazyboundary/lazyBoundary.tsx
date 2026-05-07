import React, { Suspense } from 'react';

type Props = {
  children: React.ReactNode;
};

export const LazyBoundary = ({ children }: Props) => {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      {children}
    </Suspense>
  );
};
