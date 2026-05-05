import React, { useMemo } from 'react';
import { Progress } from '@/components/ui/progress';
import { Check, X, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PasswordStrengthIndicatorProps {
  password: string;
}

interface PasswordRequirement {
  label: string;
  met: boolean;
  regex?: RegExp;
}

interface PasswordStrength {
  score: number; // 0-4
  label: string;
  color: string;
  requirements: PasswordRequirement[];
}

export const PasswordStrengthIndicator: React.FC<PasswordStrengthIndicatorProps> = ({
  password
}) => {
  const strength = useMemo((): PasswordStrength => {
    const requirements: PasswordRequirement[] = [
      {
        label: 'At least 8 characters',
        met: password.length >= 8
      },
      {
        label: 'Contains lowercase letter',
        met: /[a-z]/.test(password),
        regex: /[a-z]/
      },
      {
        label: 'Contains uppercase letter',
        met: /[A-Z]/.test(password),
        regex: /[A-Z]/
      },
      {
        label: 'Contains number',
        met: /\d/.test(password),
        regex: /\d/
      },
      {
        label: 'Contains special character',
        met: /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/.test(password),
        regex: /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?]/
      }
    ];

    const metCount = requirements.filter(r => r.met).length;
    
    let score = 0;
    let label = 'Very Weak';
    let color = 'text-destructive';

    if (metCount === 5) {
      score = 4;
      label = 'Strong';
      color = 'text-green-600';
    } else if (metCount === 4) {
      score = 3;
      label = 'Good';
      color = 'text-blue-600';
    } else if (metCount === 3) {
      score = 2;
      label = 'Fair';
      color = 'text-yellow-600';
    } else if (metCount >= 1) {
      score = 1;
      label = 'Weak';
      color = 'text-orange-600';
    }

    return {
      score,
      label,
      color,
      requirements
    };
  }, [password]);

  if (!password) return null;

  const progressValue = (strength.score / 4) * 100;

  return (
    <div className="space-y-3">
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Password Strength</span>
          <span className={cn("text-sm font-semibold", strength.color)}>
            {strength.label}
          </span>
        </div>
        <Progress 
          value={progressValue} 
          className={cn(
            "h-2 transition-all",
            strength.score === 4 && "[&>div]:bg-green-600",
            strength.score === 3 && "[&>div]:bg-blue-600",
            strength.score === 2 && "[&>div]:bg-yellow-600",
            strength.score === 1 && "[&>div]:bg-orange-600",
            strength.score === 0 && "[&>div]:bg-destructive"
          )}
        />
      </div>

      <div className="space-y-1">
        <p className="text-xs font-medium text-muted-foreground">Requirements:</p>
        <div className="space-y-1">
          {strength.requirements.map((req, index) => (
            <div key={index} className="flex items-center gap-2 text-xs">
              {req.met ? (
                <Check className="h-3 w-3 text-green-600 flex-shrink-0" />
              ) : (
                <X className="h-3 w-3 text-muted-foreground flex-shrink-0" />
              )}
              <span className={cn(
                "transition-colors",
                req.met ? "text-foreground" : "text-muted-foreground"
              )}>
                {req.label}
              </span>
            </div>
          ))}
        </div>
      </div>

      {password.length > 0 && strength.score < 4 && (
        <div className="flex items-start gap-2 p-2 bg-blue-50 dark:bg-blue-950/20 border border-blue-200 dark:border-blue-800 rounded-md">
          <AlertCircle className="h-4 w-4 text-blue-600 dark:text-blue-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-blue-800 dark:text-blue-300">
            {strength.score < 2 
              ? 'Your password is too weak. Please meet all requirements for better security.'
              : 'Consider meeting all requirements for a stronger password.'}
          </p>
        </div>
      )}

      {strength.score === 4 && (
        <div className="flex items-start gap-2 p-2 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-md">
          <Check className="h-4 w-4 text-green-600 dark:text-green-400 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-green-800 dark:text-green-300">
            Great! Your password meets all security requirements.
          </p>
        </div>
      )}
    </div>
  );
};
