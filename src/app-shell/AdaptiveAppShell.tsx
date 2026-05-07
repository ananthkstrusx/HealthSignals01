import React from 'react';

interface Props {
  children: React.ReactNode;
}

export default function AdaptiveAppShell({
  children
}: Props) {

  return (

    <div className="min-h-screen flex flex-col bg-background">

      <header className="
        h-14
        border-b
        flex
        items-center
        px-4
        sticky
        top-0
        bg-background
        z-50
      ">

        <div className="font-semibold">
          HealthSignals
        </div>

      </header>

      <main className="flex-1 overflow-auto">
        {children}
      </main>

    </div>

  );

}
