import { useTwinSphere } from "../context/useTwinSphere";
import { VitalRing } from "./VitalRing";
import { Heart, Droplets, Activity, Wind, Brain } from "lucide-react";

export function VitalsRingsSection() {
  const { twinState } = useTwinSphere();
  const { vitals, biomarkers } = twinState;

  // Calculate stress score from HRV (inverse relationship - lower HRV = higher stress)
  const stressScore = vitals.hrv !== null 
    ? Math.max(0, Math.min(100, 100 - (vitals.hrv / 1.5))) 
    : null;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium text-muted-foreground">Live Vitals</h3>
        {vitals.lastUpdated && (
          <span className="text-xs text-muted-foreground">
            Updated {new Date(vitals.lastUpdated).toLocaleTimeString()}
          </span>
        )}
      </div>
      
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {/* Heart Rate */}
        <VitalRing
          label="Heart Rate"
          value={vitals.heartRate}
          unit="bpm"
          min={40}
          max={180}
          optimalMin={60}
          optimalMax={100}
          icon={<Heart className="h-4 w-4" />}
          dataSource="AcuVital One"
          trend={vitals.heartRate && vitals.heartRate > 100 ? "up" : vitals.heartRate && vitals.heartRate < 60 ? "down" : "stable"}
        />

        {/* Blood Pressure - Systolic */}
        <VitalRing
          label="BP Systolic"
          value={vitals.bloodPressure?.systolic ?? null}
          unit="mmHg"
          min={80}
          max={200}
          optimalMin={90}
          optimalMax={120}
          icon={<Activity className="h-4 w-4" />}
          dataSource="AcuVital One"
          secondaryValue={vitals.bloodPressure?.diastolic ?? null}
          secondaryLabel="Dia"
        />

        {/* SpO2 */}
        <VitalRing
          label="SpO₂"
          value={vitals.spo2}
          unit="%"
          min={85}
          max={100}
          optimalMin={95}
          optimalMax={100}
          icon={<Wind className="h-4 w-4" />}
          dataSource="AcuVital One"
        />

        {/* Hemoglobin */}
        <VitalRing
          label="Hemoglobin"
          value={biomarkers.hemoglobin}
          unit="g/dL"
          min={8}
          max={18}
          optimalMin={12}
          optimalMax={16}
          icon={<Droplets className="h-4 w-4" />}
          dataSource="AcuVital One"
        />

        {/* Stress Score */}
        <VitalRing
          label="Stress"
          value={stressScore}
          unit="score"
          min={0}
          max={100}
          optimalMin={0}
          optimalMax={40}
          icon={<Brain className="h-4 w-4" />}
          dataSource="AcuVital One"
          trend={stressScore !== null && stressScore > 60 ? "up" : stressScore !== null && stressScore < 30 ? "down" : "stable"}
        />
      </div>
    </div>
  );
}
