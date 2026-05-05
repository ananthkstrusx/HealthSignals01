import React from 'react';
import { AIBiomarkerTabPreamble } from './AIBiomarkerTabPreamble';

interface TabWithPreambleProps {
  preamble: {
    title: string;
    description: string;
    details?: string;
    interpretation?: string;
  };
  icon?: React.ReactNode;
  headerAction?: React.ReactNode;
  children: React.ReactNode;
}

export function TabWithPreamble({ preamble, icon, headerAction, children }: TabWithPreambleProps) {
  return (
    <div className="space-y-4">
      <div className={`flex gap-4 ${headerAction ? 'flex-col sm:flex-row sm:items-start sm:justify-between' : 'items-start'}`}>
        <div className={headerAction ? 'w-full sm:flex-1' : 'flex-1'}>
          <AIBiomarkerTabPreamble
            title={preamble.title}
            description={preamble.description}
            details={preamble.details}
            interpretation={preamble.interpretation}
            icon={icon}
          />
        </div>
        {headerAction && (
          <div className="flex-shrink-0">
            {headerAction}
          </div>
        )}
      </div>
      <div className="w-full overflow-x-auto">
        {children}
      </div>
    </div>
  );
}
