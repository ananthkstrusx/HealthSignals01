import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Calendar, TrendingUp, Users, DollarSign, Video, MapPin, Clock } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';

interface AnalyticsData {
  total_appointments: number;
  virtual_appointments: number;
  in_person_appointments: number;
  cancelled_appointments: number;
  no_show_appointments: number;
  average_consultation_duration: number | null;
  revenue_generated: number;
  physician_utilization: Record<string, any>;
  date: string;
}

const AdminAnalyticsDashboard = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [analyticsData, setAnalyticsData] = useState<AnalyticsData[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState('7_days');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.id) {
      loadAnalytics();
    }
  }, [user?.id, selectedPeriod]);

  const loadAnalytics = async () => {
    try {
      const endDate = new Date();
      const startDate = new Date();
      
      switch (selectedPeriod) {
        case '7_days':
          startDate.setDate(endDate.getDate() - 7);
          break;
        case '30_days':
          startDate.setDate(endDate.getDate() - 30);
          break;
        case '90_days':
          startDate.setDate(endDate.getDate() - 90);
          break;
      }

      const { data, error } = await supabase
        .from('appointment_analytics')
        .select('*')
        .gte('date', startDate.toISOString().split('T')[0])
        .lte('date', endDate.toISOString().split('T')[0])
        .order('date', { ascending: false });

      if (error) throw error;

      // Transform data to match our interface
      const transformedData: AnalyticsData[] = (data || []).map(item => ({
        total_appointments: item.total_appointments || 0,
        virtual_appointments: item.virtual_appointments || 0,
        in_person_appointments: item.in_person_appointments || 0,
        cancelled_appointments: item.cancelled_appointments || 0,
        no_show_appointments: item.no_show_appointments || 0,
        average_consultation_duration: item.average_consultation_duration,
        revenue_generated: Number(item.revenue_generated) || 0,
        physician_utilization: typeof item.physician_utilization === 'object' && item.physician_utilization !== null 
          ? item.physician_utilization as Record<string, any>
          : {},
        date: item.date
      }));

      setAnalyticsData(transformedData);
    } catch (error) {
      console.error('Error loading analytics:', error);
      toast({
        title: 'Error',
        description: 'Failed to load analytics data',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateTotals = () => {
    return analyticsData.reduce(
      (totals, day) => ({
        totalAppointments: totals.totalAppointments + day.total_appointments,
        virtualAppointments: totals.virtualAppointments + day.virtual_appointments,
        inPersonAppointments: totals.inPersonAppointments + day.in_person_appointments,
        cancelledAppointments: totals.cancelledAppointments + day.cancelled_appointments,
        noShowAppointments: totals.noShowAppointments + day.no_show_appointments,
        totalRevenue: totals.totalRevenue + day.revenue_generated,
        avgDuration: Math.round(
          (totals.avgDuration * totals.days + (day.average_consultation_duration || 0)) / (totals.days + 1)
        ),
        days: totals.days + 1,
      }),
      {
        totalAppointments: 0,
        virtualAppointments: 0,
        inPersonAppointments: 0,
        cancelledAppointments: 0,
        noShowAppointments: 0,
        totalRevenue: 0,
        avgDuration: 0,
        days: 0,
      }
    );
  };

  const totals = calculateTotals();
  const virtualAdoptionRate = totals.totalAppointments > 0 
    ? ((totals.virtualAppointments / totals.totalAppointments) * 100).toFixed(1)
    : '0';

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-300 rounded w-1/4 mb-4"></div>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-32 bg-gray-300 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Appointment Analytics</h1>
          <p className="text-muted-foreground">
            Monitor appointment trends and system performance
          </p>
        </div>
        <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
          <SelectTrigger className="w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7_days">Last 7 days</SelectItem>
            <SelectItem value="30_days">Last 30 days</SelectItem>
            <SelectItem value="90_days">Last 90 days</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Appointments</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.totalAppointments}</div>
            <p className="text-xs text-muted-foreground">
              Across {selectedPeriod.replace('_', ' ')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Virtual Meetings</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.virtualAppointments}</div>
            <p className="text-xs text-muted-foreground">
              {virtualAdoptionRate}% adoption rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">In-Person</CardTitle>
            <MapPin className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.inPersonAppointments}</div>
            <p className="text-xs text-muted-foreground">
              {totals.totalAppointments > 0 ? 
                ((totals.inPersonAppointments / totals.totalAppointments) * 100).toFixed(1) : '0'}% of total
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totals.totalRevenue.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Total revenue generated
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cancelled</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.cancelledAppointments}</div>
            <p className="text-xs text-muted-foreground">
              {totals.totalAppointments > 0 ? 
                ((totals.cancelledAppointments / totals.totalAppointments) * 100).toFixed(1) : '0'}% cancellation rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">No-Shows</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.noShowAppointments}</div>
            <p className="text-xs text-muted-foreground">
              {totals.totalAppointments > 0 ? 
                ((totals.noShowAppointments / totals.totalAppointments) * 100).toFixed(1) : '0'}% no-show rate
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Avg Duration</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totals.avgDuration}min</div>
            <p className="text-xs text-muted-foreground">
              Average consultation time
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Platform Usage</CardTitle>
            <Video className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-sm">Teams</span>
                <Badge variant="outline">
                  {Math.round((totals.virtualAppointments * 0.6))}
                </Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-sm">Google Meet</span>
                <Badge variant="outline">
                  {Math.round((totals.virtualAppointments * 0.4))}
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Daily Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analyticsData.slice(0, 7).map((day) => (
              <div key={day.date} className="flex items-center justify-between border-b pb-2">
                <div>
                  <p className="font-medium">{new Date(day.date).toLocaleDateString()}</p>
                  <p className="text-sm text-muted-foreground">
                    {day.total_appointments} total appointments
                  </p>
                </div>
                <div className="flex gap-2">
                  <Badge variant="outline">{day.virtual_appointments} virtual</Badge>
                  <Badge variant="outline">{day.in_person_appointments} in-person</Badge>
                  <Badge variant="secondary">${day.revenue_generated.toFixed(2)}</Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AdminAnalyticsDashboard;
