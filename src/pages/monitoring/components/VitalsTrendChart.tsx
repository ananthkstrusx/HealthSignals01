import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { Activity } from "lucide-react";

interface VitalReading {
  timestamp: string;
  heart_rate?: number;
  blood_pressure_systolic?: number;
  blood_pressure_diastolic?: number;
  respiratory_rate?: number;
  spo2?: number;
  temperature?: number;
}

interface VitalsTrendChartProps {
  readings: VitalReading[];
  selectedVitals?: string[];
}

const VITAL_CONFIG = {
  heart_rate: { color: "hsl(var(--destructive))", label: "Heart Rate", unit: "bpm" },
  blood_pressure_systolic: { color: "hsl(var(--primary))", label: "Systolic BP", unit: "mmHg" },
  blood_pressure_diastolic: { color: "hsl(var(--secondary))", label: "Diastolic BP", unit: "mmHg" },
  respiratory_rate: { color: "hsl(var(--accent))", label: "Resp Rate", unit: "/min" },
  spo2: { color: "hsl(142, 76%, 36%)", label: "SpO2", unit: "%" },
  temperature: { color: "hsl(38, 92%, 50%)", label: "Temp", unit: "°F" },
};

const VitalsTrendChart = ({ 
  readings, 
  selectedVitals = ["heart_rate", "spo2", "respiratory_rate"] 
}: VitalsTrendChartProps) => {
  const chartData = readings.map((reading) => ({
    time: new Date(reading.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    ...reading,
  }));

  if (readings.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Activity className="h-4 w-4" />
            Vitals Trend
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-48 flex items-center justify-center text-muted-foreground">
            No vital readings available
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base flex items-center gap-2">
          <Activity className="h-4 w-4" />
          Vitals Trend (Last 24h)
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis 
                dataKey="time" 
                tick={{ fontSize: 10 }}
                className="text-muted-foreground"
              />
              <YAxis 
                tick={{ fontSize: 10 }}
                className="text-muted-foreground"
              />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--popover))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  fontSize: "12px"
                }}
              />
              <Legend />
              {selectedVitals.map((vital) => {
                const config = VITAL_CONFIG[vital as keyof typeof VITAL_CONFIG];
                if (!config) return null;
                return (
                  <Line
                    key={vital}
                    type="monotone"
                    dataKey={vital}
                    stroke={config.color}
                    strokeWidth={2}
                    dot={{ r: 3 }}
                    name={config.label}
                  />
                );
              })}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
};

export default VitalsTrendChart;
