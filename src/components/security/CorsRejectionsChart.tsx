import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, subHours, subDays } from "date-fns";

interface CorsRejectionsChartProps {
  timeRange: "24h" | "7d" | "30d";
  detailed?: boolean;
}

interface ChartData {
  origin: string;
  rejections: number;
}

export default function CorsRejectionsChart({ timeRange, detailed = false }: CorsRejectionsChartProps) {
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCorsData();
    const interval = setInterval(fetchCorsData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [timeRange]);

  const fetchCorsData = async () => {
    setLoading(true);
    const now = new Date();
    let startTime: Date;

    switch (timeRange) {
      case "24h":
        startTime = subHours(now, 24);
        break;
      case "7d":
        startTime = subDays(now, 7);
        break;
      case "30d":
        startTime = subDays(now, 30);
        break;
    }

    try {
      const { data: securityEvents } = await supabase
        .from("security_audit_log")
        .select("details, created_at, action")
        .eq("action", "cors_rejected")
        .gte("created_at", startTime.toISOString());

      // Aggregate by origin
      const originCounts = new Map<string, number>();
      
      securityEvents?.forEach((event) => {
        const origin = (event.details as any)?.origin || "Unknown";
        originCounts.set(origin, (originCounts.get(origin) || 0) + 1);
      });

      const chartData: ChartData[] = Array.from(originCounts.entries())
        .map(([origin, rejections]) => ({
          origin: origin.length > 30 ? origin.substring(0, 27) + "..." : origin,
          rejections,
        }))
        .sort((a, b) => b.rejections - a.rejections)
        .slice(0, detailed ? 15 : 10);

      setData(chartData);
    } catch (error) {
      console.error("Error fetching CORS rejection data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="h-[300px] flex items-center justify-center">Loading...</div>;
  }

  if (data.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-muted-foreground">
        No CORS rejections in this time period
      </div>
    );
  }

  return (
    <ResponsiveContainer width="100%" height={detailed ? 400 : 300}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis 
          dataKey="origin" 
          tick={{ fontSize: 11 }}
          angle={-45}
          textAnchor="end"
          height={100}
        />
        <YAxis />
        <Tooltip />
        <Legend />
        <Bar 
          dataKey="rejections" 
          fill="hsl(var(--destructive))" 
          name="Rejections"
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
