
import React from 'react';
import { BrandLogo } from '../BrandLogo';

const SidebarHeaderComponent: React.FC = () => {
  return (
    <div className="flex items-center space-x-3 p-4">
      <BrandLogo className="h-8 w-auto" alt="Forecura Logo" />
      <div className="font-semibold text-gray-800 dark:text-gray-200">
        Forecura
      </div>
    </div>
  );
};

export default SidebarHeaderComponent;
