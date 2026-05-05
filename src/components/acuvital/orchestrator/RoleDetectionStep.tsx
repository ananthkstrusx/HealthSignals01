/**
 * RoleDetectionStep — "Are you scanning for yourself or helping someone else?"
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { User, Users } from 'lucide-react';
import { cn } from '@/lib/utils';

interface RoleDetectionStepProps {
  onSelectRole: (role: 'patient' | 'caregiver') => void;
  onBack: () => void;
}

export function RoleDetectionStep({ onSelectRole, onBack }: RoleDetectionStepProps) {
  return (
    <Card className="border-[hsl(var(--united-gold))]/30">
      <CardHeader className="text-center">
        <CardTitle className="text-xl text-foreground">
          Who is being scanned today?
        </CardTitle>
        <CardDescription>
          This helps us provide the right guidance and safety checks
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <button
            onClick={() => onSelectRole('patient')}
            className={cn(
              "flex flex-col items-center justify-center p-6 sm:p-8 rounded-lg border-2 transition-all duration-200",
              "min-h-[140px] touch-manipulation",
              "focus:outline-none focus:ring-2 focus:ring-[hsl(var(--united-gold))]/50",
              "border-border hover:border-[hsl(var(--united-gold))] hover:shadow-lg cursor-pointer bg-card"
            )}
          >
            <User className="h-10 w-10 mb-3 text-[hsl(var(--united-gold))]" />
            <span className="font-semibold text-lg text-foreground">
              I'm scanning for myself
            </span>
            <span className="text-xs text-muted-foreground mt-1 text-center">
              Patient or senior self-scan
            </span>
          </button>

          <button
            onClick={() => onSelectRole('caregiver')}
            className={cn(
              "flex flex-col items-center justify-center p-6 sm:p-8 rounded-lg border-2 transition-all duration-200",
              "min-h-[140px] touch-manipulation",
              "focus:outline-none focus:ring-2 focus:ring-[hsl(var(--united-gold))]/50",
              "border-border hover:border-[hsl(var(--united-gold))] hover:shadow-lg cursor-pointer bg-card"
            )}
          >
            <Users className="h-10 w-10 mb-3 text-[hsl(var(--united-gold))]" />
            <span className="font-semibold text-lg text-foreground">
              I'm helping someone else
            </span>
            <span className="text-xs text-muted-foreground mt-1 text-center">
              Caregiver-assisted scan
            </span>
          </button>
        </div>

        <button
          onClick={onBack}
          className="mt-4 text-sm text-muted-foreground hover:text-foreground underline w-full text-center"
        >
          ← Back to mode selection
        </button>
      </CardContent>
    </Card>
  );
}
