import { LucideIcon } from 'lucide-react';

interface PanelTitleProps {
  title: string;
  icon: LucideIcon;
  description?: string;
}

export function PanelTitle({ title, icon: Icon, description }: PanelTitleProps) {
  return (
    <div className="flex items-center gap-3 mb-4">
      <div className="p-2 rounded-lg bg-primary/10">
        <Icon className="h-5 w-5 text-primary" />
      </div>
      <div>
        <h3 className="text-lg font-semibold">{title}</h3>
        {description && (
          <p className="text-sm text-muted-foreground">{description}</p>
        )}
      </div>
    </div>
  );
}
