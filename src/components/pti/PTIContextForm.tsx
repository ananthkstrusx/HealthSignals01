/**
 * PhysioTrace™ Contextual Load Awareness — Input Form
 * 
 * Optional context inputs. Never blame. Never override signals.
 * UA color scheme, dark glassy aesthetic.
 */

import { ContextualInput } from '@/services/pti/ptiContextualLoad';

const NAVY = 'hsl(210, 100%, 13%)';
const GOLD = 'hsl(45, 100%, 42%)';

interface PTIContextFormProps {
  value: ContextualInput;
  onChange: (input: ContextualInput) => void;
}

export function PTIContextForm({ value, onChange }: PTIContextFormProps) {
  const update = (patch: Partial<ContextualInput>) => onChange({ ...value, ...patch });

  const selectClass = "w-full rounded-md border px-3 py-2 text-sm bg-background text-foreground border-border focus:outline-none focus:ring-1 focus:ring-ring";
  const labelClass = "text-xs font-semibold text-foreground mb-1 block";

  return (
    <div className="space-y-4">
      <p className="text-xs text-muted-foreground italic">
        These optional inputs anchor trajectory interpretation. They do not assign cause or override physiological signals.
      </p>

      {/* Travel */}
      <div>
        <label className={labelClass}>Recent Travel</label>
        <div className="flex items-center gap-3">
          <button
            onClick={() => update({ travel: !value.travel })}
          className="rounded-md border px-4 py-2 text-xs font-semibold transition-all"
            style={{
              backgroundColor: value.travel ? NAVY : 'transparent',
              borderColor: value.travel ? GOLD : 'hsl(var(--border))',
              color: value.travel ? 'white' : 'hsl(var(--foreground))',
            }}
          >
            {value.travel ? 'Yes' : 'No'}
          </button>
          {value.travel && (
            <select
              value={value.travelDuration || 1}
              onChange={(e) => update({ travelDuration: Number(e.target.value) })}
              className={selectClass}
              style={{ maxWidth: 140 }}
            >
              {[1, 2, 3, 5, 7, 14].map(d => (
                <option key={d} value={d}>{d} day{d > 1 ? 's' : ''}</option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Timezone Shift */}
      <div>
        <label className={labelClass}>Timezone Displacement (hours)</label>
        <select
          value={value.timezoneShift || 0}
          onChange={(e) => update({ timezoneShift: Number(e.target.value) })}
          className={selectClass}
        >
          {[0, 1, 2, 3, 4, 5, 6, 8, 10, 12].map(h => (
            <option key={h} value={h}>{h === 0 ? 'None' : `${h} hours`}</option>
          ))}
        </select>
      </div>

      {/* Work Intensity */}
      <div>
        <label className={labelClass}>Work Intensity</label>
        <div className="grid grid-cols-4 gap-1">
          {(['low', 'moderate', 'high', 'extreme'] as const).map(level => (
            <button
              key={level}
              onClick={() => update({ workIntensity: level })}
              className="rounded-md border px-2 py-2 text-xs font-semibold capitalize transition-all"
              style={{
                backgroundColor: value.workIntensity === level ? NAVY : 'transparent',
                borderColor: value.workIntensity === level ? GOLD : 'hsl(var(--border))',
                color: value.workIntensity === level ? 'white' : 'hsl(var(--foreground))',
              }}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Environmental Stress */}
      <div>
        <label className={labelClass}>Environmental Stress</label>
        <div className="grid grid-cols-3 gap-1">
          {(['low', 'moderate', 'high'] as const).map(level => (
            <button
              key={level}
              onClick={() => update({ environmentalStress: level })}
              className="rounded-md border px-2 py-2 text-xs font-semibold capitalize transition-all"
              style={{
                backgroundColor: value.environmentalStress === level ? NAVY : 'transparent',
                borderColor: value.environmentalStress === level ? GOLD : 'hsl(var(--border))',
                color: value.environmentalStress === level ? 'white' : 'hsl(var(--foreground))',
              }}
            >
              {level}
            </button>
          ))}
        </div>
      </div>

      {/* Schedule Irregularity */}
      <div>
        <label className={labelClass}>Schedule Irregularity</label>
        <div className="grid grid-cols-3 gap-1">
          {(['none', 'mild', 'significant'] as const).map(level => (
            <button
              key={level}
              onClick={() => update({ scheduleIrregularity: level })}
              className="rounded-md border px-2 py-2 text-xs font-semibold capitalize transition-all"
              style={{
                backgroundColor: value.scheduleIrregularity === level ? NAVY : 'transparent',
                borderColor: value.scheduleIrregularity === level ? GOLD : 'hsl(var(--border))',
                color: value.scheduleIrregularity === level ? 'white' : 'hsl(var(--foreground))',
              }}
            >
              {level}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
