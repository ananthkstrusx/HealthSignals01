import { LucideIcon } from 'lucide-react';

interface InfoBannerProps {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  gradient?: 'purple' | 'blue' | 'green' | 'orange' | 'red' | 'yellow' | 'cyan' | 'indigo';
}

const gradientClasses = {
  purple: 'from-primary/10 via-violet-500/5 to-transparent border-primary/20',
  blue: 'from-blue-500/10 via-blue-400/5 to-transparent border-blue-500/20',
  green: 'from-green-500/10 via-emerald-400/5 to-transparent border-green-500/20',
  orange: 'from-orange-500/10 via-amber-400/5 to-transparent border-orange-500/20',
  red: 'from-red-500/10 via-rose-400/5 to-transparent border-red-500/20',
  yellow: 'from-amber-500/10 via-yellow-400/5 to-transparent border-amber-500/20',
  cyan: 'from-cyan-500/10 via-teal-400/5 to-transparent border-cyan-500/20',
  indigo: 'from-indigo-500/10 via-violet-400/5 to-transparent border-indigo-500/20'
};

const iconBgClasses = {
  purple: 'bg-primary/10 text-primary',
  blue: 'bg-blue-500/10 text-blue-500',
  green: 'bg-green-500/10 text-green-500',
  orange: 'bg-orange-500/10 text-orange-500',
  red: 'bg-red-500/10 text-red-500',
  yellow: 'bg-amber-500/10 text-amber-500',
  cyan: 'bg-cyan-500/10 text-cyan-500',
  indigo: 'bg-indigo-500/10 text-indigo-500'
};

export function InfoBanner({ title, subtitle, icon: Icon, gradient = 'purple' }: InfoBannerProps) {
  return (
    <div className={`rounded-xl border bg-gradient-to-br p-4 sm:p-6 ${gradientClasses[gradient]}`}>
      <div className="flex items-start gap-4">
        <div className={`p-2 sm:p-3 rounded-xl ${iconBgClasses[gradient]} shrink-0`}>
          <Icon className="h-5 w-5 sm:h-6 sm:w-6" />
        </div>
        <div className="min-w-0">
          <h2 className="text-lg sm:text-xl font-semibold mb-1">{title}</h2>
          <p className="text-sm text-muted-foreground leading-relaxed">{subtitle}</p>
        </div>
      </div>
    </div>
  );
}
