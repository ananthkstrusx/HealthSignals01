/**
 * Accordion Section Component
 * Collapsible section with RBAC filtering built-in
 */

import React from 'react';
import {
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
} from '@/components/ui/accordion';
import { cn } from '@/lib/utils';
import { LucideIcon } from 'lucide-react';

interface AccordionSectionProps {
  sectionId: string;
  title: string;
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
  contentClassName?: string;
  disabled?: boolean;
}

export const AccordionSection: React.FC<AccordionSectionProps> = ({
  sectionId,
  title,
  icon: Icon,
  children,
  className,
  contentClassName,
  disabled = false,
}) => {
  return (
    <AccordionItem 
      value={sectionId} 
      className={cn(
        "border-2 rounded-xl bg-card overflow-hidden",
        "border-united-blue-light/30 dark:border-slate-700",
        "hover:border-united-blue/50 transition-colors",
        disabled && "opacity-50 pointer-events-none",
        className
      )}
    >
      <AccordionTrigger 
        className={cn(
          "px-4 py-3 hover:no-underline transition-colors",
          "hover:bg-united-blue-muted dark:hover:bg-united-navy-light",
          "[&[data-state=open]]:bg-gradient-to-r [&[data-state=open]]:from-united-navy [&[data-state=open]]:to-united-navy-light [&[data-state=open]]:text-white"
        )}
      >
        <div className="flex items-center gap-3">
          {Icon && (
            <div className={cn(
              "p-1.5 rounded-lg transition-colors",
              "bg-united-navy"
            )}>
              <Icon className="h-4 w-4 text-white" />
            </div>
          )}
          <span className="font-semibold text-sm">{title}</span>
        </div>
      </AccordionTrigger>
      <AccordionContent className={cn("px-4 pb-4 border-t border-united-gold/30", contentClassName)}>
        {children}
      </AccordionContent>
    </AccordionItem>
  );
};

export default AccordionSection;
