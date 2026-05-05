import { AlertTriangle, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface AIDisclaimerProps {
  variant?: 'inline' | 'banner' | 'compact';
  className?: string;
}

export function AIDisclaimer({ variant = 'inline', className }: AIDisclaimerProps) {
  if (variant === 'compact') {
    return (
      <span className={cn("text-xs text-muted-foreground italic", className)}>
        *AI-estimated values for screening only. Not for clinical diagnosis.
      </span>
    );
  }

  if (variant === 'banner') {
    return (
      <div className={cn(
        "flex items-start gap-3 p-4 rounded-xl border border-amber-200 dark:border-amber-800/50",
        "bg-gradient-to-r from-amber-50/80 to-orange-50/50 dark:from-amber-950/30 dark:to-orange-950/20",
        className
      )}>
        <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="text-sm font-medium text-amber-800 dark:text-amber-200">
            AI-Assisted Screening Tool
          </p>
          <p className="text-xs text-amber-700 dark:text-amber-300/80">
            All biomarker values, risk scores, and health insights shown are AI-estimated approximations 
            intended for wellness screening purposes only. These are <strong>not</strong> clinical diagnoses. 
            Always consult a qualified healthcare professional for medical advice, diagnosis, or treatment.
          </p>
        </div>
      </div>
    );
  }

  // Default inline variant
  return (
    <div className={cn(
      "flex items-center gap-2 px-3 py-2 rounded-lg bg-muted/50 border border-border/50",
      className
    )}>
      <Info className="h-4 w-4 text-muted-foreground shrink-0" />
      <p className="text-xs text-muted-foreground">
        AI-estimated values for wellness screening. Consult a healthcare professional for diagnosis.
      </p>
    </div>
  );
}
