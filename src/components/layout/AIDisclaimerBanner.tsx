import React from 'react';
import { Brain } from 'lucide-react';

export const AIDisclaimerBanner: React.FC = () => {
  return (
    <div className="bg-united-navy-light/50 border-t border-united-navy-lighter py-3 px-4">
      <div className="container mx-auto max-w-6xl">
        <p className="text-xs text-white/90 text-center flex items-center justify-center gap-2 leading-relaxed">
          <Brain className="h-3.5 w-3.5 flex-shrink-0 text-united-gold-light" />
          <span>
            Forecura uses advanced AI to estimate key health indicators for early screening. 
            Because measurements can be influenced by lighting, positioning, and device quality, 
            some deviations are normal. These insights are not a substitute for professional 
            medical advice. For any health concerns, please speak with your doctor.
          </span>
        </p>
      </div>
    </div>
  );
};
