import React, { useMemo } from 'react';
import zxcvbn from 'zxcvbn';
import { Progress } from '@/components/ui/progress';
import { Shield, AlertTriangle, CheckCircle2 } from 'lucide-react';

interface PasswordStrengthMeterProps {
  password: string;
  userInputs?: string[];
}

const strengthConfig = {
  0: {
    label: 'Very Weak',
    color: 'bg-destructive',
    textColor: 'text-destructive',
    icon: AlertTriangle,
    progress: 20,
  },
  1: {
    label: 'Weak',
    color: 'bg-orange-500',
    textColor: 'text-orange-600',
    icon: AlertTriangle,
    progress: 40,
  },
  2: {
    label: 'Fair',
    color: 'bg-yellow-500',
    textColor: 'text-yellow-600',
    icon: Shield,
    progress: 60,
  },
  3: {
    label: 'Good',
    color: 'bg-blue-500',
    textColor: 'text-blue-600',
    icon: Shield,
    progress: 80,
  },
  4: {
    label: 'Strong',
    color: 'bg-green-500',
    textColor: 'text-green-600',
    icon: CheckCircle2,
    progress: 100,
  },
};

export const PasswordStrengthMeter: React.FC<PasswordStrengthMeterProps> = ({
  password,
  userInputs = [],
}) => {
  const analysis = useMemo(() => {
    if (!password) {
      return null;
    }
    return zxcvbn(password, userInputs);
  }, [password, userInputs]);

  if (!password || !analysis) {
    return null;
  }

  const score = analysis.score as keyof typeof strengthConfig;
  const config = strengthConfig[score];
  const Icon = config.icon;

  // Get crack time estimate
  const getCrackTimeDisplay = () => {
    const time = analysis.crack_times_display.offline_slow_hashing_1e4_per_second;
    return time;
  };

  // Get specific feedback
  const getFeedback = () => {
    const feedback = analysis.feedback;
    const messages: string[] = [];

    if (feedback.warning) {
      messages.push(feedback.warning);
    }

    if (feedback.suggestions && feedback.suggestions.length > 0) {
      messages.push(...feedback.suggestions);
    }

    return messages;
  };

  const feedbackMessages = getFeedback();

  return (
    <div className="space-y-2 text-sm">
      {/* Strength indicator */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Icon className={`h-4 w-4 ${config.textColor}`} />
          <span className={`font-medium ${config.textColor}`}>
            {config.label}
          </span>
        </div>
        <span className="text-xs text-muted-foreground">
          Crack time: {getCrackTimeDisplay()}
        </span>
      </div>

      {/* Progress bar */}
      <div className="relative">
        <Progress value={config.progress} className="h-2" />
        <div
          className={`absolute inset-0 h-2 rounded-full transition-all ${config.color}`}
          style={{ width: `${config.progress}%` }}
        />
      </div>

      {/* Feedback messages */}
      {feedbackMessages.length > 0 && score < 3 && (
        <div className="space-y-1">
          {feedbackMessages.map((message, idx) => (
            <p key={idx} className="text-xs text-muted-foreground">
              • {message}
            </p>
          ))}
        </div>
      )}

      {/* Pattern warnings */}
      {analysis.sequence.length > 0 && score < 3 && (
        <div className="text-xs text-muted-foreground">
          <p className="font-medium">Detected patterns:</p>
          <ul className="list-disc list-inside space-y-0.5 ml-2">
            {analysis.sequence.slice(0, 3).map((match, idx) => (
              <li key={idx}>
                {match.pattern === 'dictionary' && 'Common word detected'}
                {match.pattern === 'sequence' && 'Sequential characters'}
                {match.pattern === 'repeat' && 'Repeated characters'}
                {match.pattern === 'date' && 'Date pattern detected'}
                {!['dictionary', 'sequence', 'repeat', 'date'].includes(match.pattern) && 'Common pattern'}
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Strength recommendation */}
      {score >= 3 && (
        <p className="text-xs text-green-600">
          ✓ This password is secure enough for most purposes
        </p>
      )}
    </div>
  );
};
