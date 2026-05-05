import { HeartPulse, ShieldCheck } from 'lucide-react';
import type { ConsentedSenior } from './FamilySeniorList';

interface Props {
  senior: ConsentedSenior;
}

export function FamilySeniorHeader({ senior }: Props) {
  return (
    <div className="rounded-xl border bg-white p-5 flex items-center gap-4 shadow-sm">
      <div className="h-14 w-14 rounded-full bg-[#0B2347] flex items-center justify-center">
        <HeartPulse className="h-7 w-7 text-white" />
      </div>
      <div className="flex-1">
        <h2 className="text-xl font-bold text-gray-900">{senior.fullName}</h2>
        <div className="flex items-center gap-2 mt-1">
          <ShieldCheck className="h-4 w-4 text-green-600" />
          <span className="text-sm text-muted-foreground">
            Access Granted {senior.consentGrantedAt ? `• ${new Date(senior.consentGrantedAt).toLocaleDateString()}` : ''}
          </span>
        </div>
      </div>
    </div>
  );
}
