import { Activity, Bell, MessageSquare, Calendar, Brain, MoreHorizontal } from 'lucide-react';

export type FamilyTileId = 'health' | 'alerts' | 'communication' | 'appointments' | 'nudging' | 'others';

const tiles: { id: FamilyTileId; label: string; icon: React.ElementType }[] = [
  { id: 'health', label: 'Health Overview', icon: Activity },
  { id: 'alerts', label: 'Alerts', icon: Bell },
  { id: 'communication', label: 'Communication', icon: MessageSquare },
  { id: 'appointments', label: 'Appointments', icon: Calendar },
  { id: 'nudging', label: 'AI Nudging', icon: Brain },
  { id: 'others', label: 'Others', icon: MoreHorizontal },
];

interface Props {
  selected: FamilyTileId | null;
  onSelect: (id: FamilyTileId) => void;
}

export function FamilyTileNavigator({ selected, onSelect }: Props) {
  return (
    <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
      {tiles.map(tile => {
        const isActive = selected === tile.id;
        return (
          <button
            key={tile.id}
            onClick={() => onSelect(tile.id)}
            className={`flex flex-col items-center justify-center gap-2 rounded-xl border p-3 min-h-[80px] transition-all ${
              isActive
                ? 'bg-[#0B2347] text-white border-[#0B2347]'
                : 'bg-white text-gray-900 border-gray-200 hover:bg-[#0B2347] hover:text-white hover:border-[#0B2347]'
            }`}
          >
            <tile.icon className="h-5 w-5" />
            <span className="text-xs font-semibold text-center leading-tight">{tile.label}</span>
          </button>
        );
      })}
    </div>
  );
}
