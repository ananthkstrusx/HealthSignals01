import { Activity, Heart, Thermometer } from 'lucide-react';

interface Props {
  seniorId: string;
}

export function FamilyHealthSummary({ seniorId: _seniorId }: Props) {
  // In production, this would fetch real data for the senior via consent-gated queries
  const summary = [
    { label: 'Overall Status', value: 'Good', color: 'text-green-600', icon: Activity },
    { label: 'Heart Rate', value: '72 bpm', color: 'text-green-600', icon: Heart },
    { label: 'Last Activity', value: '2 hours ago', color: 'text-gray-600', icon: Thermometer },
  ];

  return (
    <div className="grid grid-cols-3 gap-3">
      {summary.map(item => (
        <div key={item.label} className="rounded-xl border bg-white p-4 text-center shadow-sm">
          <item.icon className={`h-5 w-5 mx-auto mb-2 ${item.color}`} />
          <p className="text-xs text-muted-foreground">{item.label}</p>
          <p className={`text-lg font-bold ${item.color}`}>{item.value}</p>
        </div>
      ))}
    </div>
  );
}
