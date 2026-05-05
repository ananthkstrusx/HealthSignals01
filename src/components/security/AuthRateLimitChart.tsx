import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { format, subHours, subDays } from "date-fns";

interface AuthRateLimitChartProps {
  timeRange: "24h" | "7d" | "30d";
  detailed?: boolean;
}

interface ChartData {
  timestamp: string;
  failed: number;
  blocked: number;
}

export default function AuthRateLimitChart({ timeRange, detailed = false }: AuthRateLimitChartProps) {
  const [data, setData] = useState<ChartData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAuthData();
    const interval = setInterval(fetchAuthData, 60000); // Refresh every minute
    return () => clearInterval(interval);
  }, [timeRange]);

  const fetchAuthData = async () => {
    setLoading(true);
    const now = new Date();
    let startTime: Date;
    let bucketSize: number;

    switch (timeRange) {
      case "24h":
        startTime = subHours(now, 24);
        bucketSize = 60; // 1 hour buckets
        break;
      case "7d":
        startTime = subDays(now, 7);
        bucketSize = 360; // 6 hour buckets
        break;
      case "30d":
        startTime = subDays(now, 30);
        bucketSize = 1440; // 24 hour buckets
        break;
    }

    try {
      const { data: authAttempts } = await supabase
        .from("auth_attempts")
        .select("created_at, status, attempt_type, failure_reason")
        .gte("created_at", startTime.toISOString())
        .order("created_at");

      // Group data into time buckets
      const buckets = new Map<string, { failed: number; blocked: number }>();
      
      authAttempts?.forEach((attempt) => {
        const timestamp = new Date(attempt.created_at);
        const bucketKey = format(
          new Date(Math.floor(timestamp.getTime() / (bucketSize * 60000)) * bucketSize * 60000),
          "yyyy-MM-dd HH:mm"
        );

        if (!buckets.has(bucketKey)) {
          buckets.set(bucketKey, { failed: 0, blocked: 0 });
        }

        const bucket = buckets.get(bucketKey)!;
        if (attempt.status === "failed") {
          bucket.failed++;
        }
        if (attempt.failure_reason?.includes("rate_limit")) {
          bucket.blocked++;
        }
      });

      const chartData: ChartData[] = Array.from(buckets.entries()).map(([timestamp, counts]) => ({
        timestamp,
        ...counts,
      }));

      setData(chartData);
    } catch (error) {
      console.error("Error fetching auth rate limit data:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="h-[300px] flex items-center justify-center">Loading...</div>;
  }

  return (
    <ResponsiveContainer width="100%" height={detailed ? 400 : 300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis 
          dataKey="timestamp" 
          tick={{ fontSize: 12 }}
          tickFormatter={(value) => format(new Date(value), "MMM dd HH:mm")}
        />
        <YAxis />
        <Tooltip 
          labelFormatter={(value) => format(new Date(value), "MMM dd, yyyy HH:mm")}
        />
        <Legend />
        <Line 
          type="monotone" 
          dataKey="failed" 
          stroke="hsl(var(--destructive))" 
          name="Failed Attempts"
          strokeWidth={2}
        />
        <Line 
          type="monotone" 
          dataKey="blocked" 
          stroke="hsl(var(--warning))" 
          name="Rate Limited"
          strokeWidth={2}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
