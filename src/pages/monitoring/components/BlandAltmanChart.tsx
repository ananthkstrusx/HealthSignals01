import { useMemo } from "react";
import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ReferenceLine, ResponsiveContainer, Legend } from "recharts";
import { type ValidationRecord, type BlandAltmanStats, computeBlandAltmanStats } from "@/services/monitoringService";

interface BlandAltmanChartProps {
  validations: ValidationRecord[];
  stats: BlandAltmanStats | null;
}

const BlandAltmanChart = ({ validations, stats: providedStats }: BlandAltmanChartProps) => {
  const { chartData, stats } = useMemo(() => {
    if (validations.length < 2) {
      return { chartData: [], stats: null };
    }

    const data = validations.map((v) => ({
      mean: (v.screening_value + v.device_value) / 2,
      difference: v.device_value - v.screening_value,
      biomarker: v.biomarker_name,
      withinThreshold: v.within_threshold,
    }));

    const computedStats = providedStats || computeBlandAltmanStats(validations);

    return { chartData: data, stats: computedStats };
  }, [validations, providedStats]);

  if (chartData.length < 2 || !stats) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground">
        Need at least 2 validation records to generate chart
      </div>
    );
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload;
      return (
        <div className="bg-background border rounded-lg p-3 shadow-lg">
          <p className="font-medium">{data.biomarker}</p>
          <p className="text-sm">Mean: {data.mean.toFixed(2)}</p>
          <p className="text-sm">Difference: {data.difference.toFixed(2)}</p>
          <p className={`text-sm ${data.withinThreshold ? 'text-green-600' : 'text-red-600'}`}>
            {data.withinThreshold ? 'Within threshold' : 'Outside threshold'}
          </p>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-4">
      <ResponsiveContainer width="100%" height={300}>
        <ScatterChart margin={{ top: 20, right: 20, bottom: 20, left: 20 }}>
          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
          <XAxis 
            dataKey="mean" 
            name="Mean" 
            type="number"
            label={{ value: 'Mean of AI & Device', position: 'bottom', offset: 0 }}
            className="text-muted-foreground"
          />
          <YAxis 
            dataKey="difference" 
            name="Difference"
            label={{ value: 'Device - AI', angle: -90, position: 'left', offset: 0 }}
            className="text-muted-foreground"
          />
          <Tooltip content={<CustomTooltip />} />
          
          {/* Mean bias line */}
          <ReferenceLine 
            y={stats.mean_bias} 
            stroke="hsl(var(--primary))" 
            strokeWidth={2}
            label={{ value: `Bias: ${stats.mean_bias.toFixed(2)}`, position: 'right' }}
          />
          
          {/* Upper limit of agreement */}
          <ReferenceLine 
            y={stats.upper_loa} 
            stroke="hsl(var(--destructive))" 
            strokeDasharray="5 5"
            label={{ value: `+1.96 SD: ${stats.upper_loa.toFixed(2)}`, position: 'right' }}
          />
          
          {/* Lower limit of agreement */}
          <ReferenceLine 
            y={stats.lower_loa} 
            stroke="hsl(var(--destructive))" 
            strokeDasharray="5 5"
            label={{ value: `-1.96 SD: ${stats.lower_loa.toFixed(2)}`, position: 'right' }}
          />
          
          {/* Zero line */}
          <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeWidth={1} />
          
          <Scatter 
            name="Validations" 
            data={chartData} 
            fill="hsl(var(--primary))"
            shape={(props: any) => {
              const { cx, cy, payload } = props;
              return (
                <circle
                  cx={cx}
                  cy={cy}
                  r={6}
                  fill={payload.withinThreshold ? "hsl(142, 76%, 36%)" : "hsl(0, 84%, 60%)"}
                  fillOpacity={0.7}
                  stroke={payload.withinThreshold ? "hsl(142, 76%, 36%)" : "hsl(0, 84%, 60%)"}
                  strokeWidth={1}
                />
              );
            }}
          />
        </ScatterChart>
      </ResponsiveContainer>

      <div className="flex flex-wrap gap-4 justify-center text-sm">
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-green-500" />
          <span>Within Threshold</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-3 h-3 rounded-full bg-red-500" />
          <span>Outside Threshold</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-0.5 bg-primary" />
          <span>Mean Bias</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="w-8 h-0.5 border-t-2 border-dashed border-destructive" />
          <span>±1.96 SD</span>
        </div>
      </div>
    </div>
  );
};

export default BlandAltmanChart;
