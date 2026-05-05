/**
 * FooterConfidenceNote Component
 * Fixed transparency copy explaining Digital Twin behavior
 */

import { Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FooterConfidenceNoteProps {
  className?: string;
}

// Mandatory microtext per clinical language specification
const MANDATORY_MICROTEXT = "Values shown are AI-estimated approximations for screening and trend monitoring only. They are not diagnostic and should not replace medical testing or professional advice.";

export const FooterConfidenceNote = ({ className }: FooterConfidenceNoteProps) => {
  return (
    <div className={cn(
      "flex items-start gap-2 p-3 rounded-lg bg-muted/50 border border-border/50",
      className
    )}>
      <Info className="h-4 w-4 text-muted-foreground mt-0.5 flex-shrink-0" />
      <p className="text-xs text-muted-foreground leading-relaxed">
        {MANDATORY_MICROTEXT}
      </p>
    </div>
  );
};

export default FooterConfidenceNote;
