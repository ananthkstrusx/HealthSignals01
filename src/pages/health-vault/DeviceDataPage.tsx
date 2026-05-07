
import React, { memo,  useState  } from 'react';
import { useWearableData } from '@/hooks/useWearableData';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Loader2, RefreshCcw, Plus, AlertCircle, BarChart2, LineChart, Smartphone } from 'lucide-react';
import { DataTimeRange } from '@/types/wearables';
import { ResponsiveContainer, LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, BarChart, Bar } from 'recharts';
import { format } from 'date-fns';
import { HealthMobileLayout } from '@/components/health/HealthMobileLayout';
import { MobileHealthTabs } from '@/components/health/MobileHealthTabs';

const timeRangeOptions: { value: DataTimeRange; label: string }[] = [
  { value: '24h', label: 'Last 24 Hours' },
  { value: '7d', label: '7 Days' },
  { value: '30d', label: '30 Days' },
  { value: '90d', label: '90 Days' },
];

const chartColors = {
  weight: '#10b981',
  blood_pressure_systolic: '#dc2626',
  blood_pressure_diastolic: '#2563eb',
  temperature: '#f59e0b',
  blood_glucose: '#8b5cf6',
  oxygen_saturation: '#3b82f6'};

const DeviceDataPage = () => {
  const {
    loading,
    deviceData,
    timeRange,
    setTimeRange,
    selectedDevices,
    setSelectedDevices,
    selectedDataTypes,
    setSelectedDataTypes,
    availableDataTypes,
    addMockData,
    refreshData} = useWearableData();

  const [chartType, setChartType] = useState<'line' | 'bar'>('line');

  // Group data by type for visualization
  const dataByType = deviceData.reduce((acc, item) => {
    if (!acc[item.measurement_type]) {
      acc[item.measurement_type] = [];
    }
    
    // Add to the array
    acc[item.measurement_type].push({
      timestamp: item.timestamp,
      value: item.value,
      formattedTime: format(new Date(item.timestamp), 'MMM dd, HH:mm'),
      unit: item.unit || '',
      device: item.device_type
    });
    
    return acc;
  }, {} as Record<string, any[]>);

  // Get unique devices from the data for filtering
  const availableDevices = Array.from(new Set(deviceData.map(item => item.device_type)));

  const filterControls = (
    <div className="flex flex-col sm:flex-row gap-3 sm:gap-2">
      <Select value={timeRange} onValueChange={(value) => setTimeRange(value as DataTimeRange)}>
        <SelectTrigger className="w-[180px]">
          <SelectValue placeholder="Select time range" />
        </SelectTrigger>
        <SelectContent>
          {timeRangeOptions.map(option => (
            <SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button variant="outline" onClick={refreshData} disabled={loading}>
        <RefreshCcw className="h-4 w-4 mr-2" />
        Refresh
      </Button>
      <Button onClick={addMockData} disabled={loading}>
        <Plus className="h-4 w-4 mr-2" />
        Add Demo Data
      </Button>
    </div>
  );

  const filtersTab = (
    <Card>
      <CardHeader>
        <CardTitle>Filters & Chart Settings</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <h3 className="font-medium mb-2">Measurement Types</h3>
          <div className="flex flex-wrap gap-1">
            {availableDataTypes.length === 0 ? (
              <p className="text-sm text-muted-foreground">No data available</p>
            ) : (
              availableDataTypes.map(type => (
                <Badge 
                  key={type} 
                  variant={selectedDataTypes.includes(type) ? 'default' : 'outline'} 
                  className="cursor-pointer"
                  onClick={() => {
                    if (selectedDataTypes.includes(type)) {
                      setSelectedDataTypes(selectedDataTypes.filter(t => t !== type));
                    } else {
                      setSelectedDataTypes([...selectedDataTypes, type]);
                    }
                  }}
                >
                  {type.replace(/_/g, ' ')}
                </Badge>
              ))
            )}
          </div>
        </div>
        <div>
          <h3 className="font-medium mb-2">Devices</h3>
          <div className="flex flex-wrap gap-1">
            {availableDevices.length === 0 ? (
              <p className="text-sm text-muted-foreground">No devices available</p>
            ) : (
              availableDevices.map(device => (
                <Badge 
                  key={device} 
                  variant={selectedDevices.includes(device) ? 'default' : 'outline'} 
                  className="cursor-pointer"
                  onClick={() => {
                    if (selectedDevices.includes(device)) {
                      setSelectedDevices(selectedDevices.filter(d => d !== device));
                    } else {
                      setSelectedDevices([...selectedDevices, device]);
                    }
                  }}
                >
                  {device.replace(/_/g, ' ')}
                </Badge>
              ))
            )}
          </div>
        </div>
        <div>
          <h3 className="font-medium mb-2">Chart Type</h3>
          <div className="flex gap-2">
            <Button 
              size="sm" 
              variant={chartType === 'line' ? 'default' : 'outline'} 
              onClick={() => setChartType('line')}
            >
              <LineChart className="h-4 w-4 mr-2" />
              Line
            </Button>
            <Button 
              size="sm" 
              variant={chartType === 'bar' ? 'default' : 'outline'} 
              onClick={() => setChartType('bar')}
            >
              <BarChart2 className="h-4 w-4 mr-2" />
              Bar
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );

  const chartsTab = loading ? (
    <Card>
      <CardContent className="flex items-center justify-center p-12">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </CardContent>
    </Card>
  ) : deviceData.length === 0 ? (
    <Card>
      <CardContent className="p-6">
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>No data found</AlertTitle>
          <AlertDescription className="space-y-2">
            <p>No device measurement data is currently available.</p>
            <p>Connect a measurement device or add demo data to see visualizations.</p>
            <Button onClick={addMockData} className="mt-2">
              <Plus className="h-4 w-4 mr-2" />
              Add Demo Data
            </Button>
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  ) : (
    <div className="space-y-4">
      {Object.keys(dataByType).length === 0 ? (
        <Card>
          <CardContent className="p-6">
            <p className="text-center text-muted-foreground">No data for the selected filters</p>
          </CardContent>
        </Card>
      ) : (
        Object.entries(dataByType).map(([measurementType, data]) => (
          <Card key={measurementType}>
            <CardHeader className="pb-2">
              <CardTitle>{measurementType.replace(/_/g, ' ')}</CardTitle>
              <CardDescription>
                {data.length} measurements from {Array.from(new Set(data.map(item => item.device))).join(', ')}
              </CardDescription>
            </CardHeader>
            <CardContent className="pt-0">
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  {chartType === 'line' ? (
                    <RechartsLineChart
                      data={data.sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime())}
                      margin={{ top: 20, right: 30, left: 20, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="formattedTime"
                        tick={{ fontSize: 12 }}
                        interval="preserveStartEnd"
                      />
                      <YAxis
                        tick={{ fontSize: 12 }}
                        label={{ 
                          value: data[0]?.unit || '', 
                          angle: -90, 
                          position: 'insideLeft',
                          style: { textAnchor: 'middle' }
                        }}
                      />
                      <Tooltip 
                        formatter={(value: number) => [`${value} ${data[0]?.unit || ''}`, measurementType.replace(/_/g, ' ')]}
                      />
                      <Legend />
                      <Line 
                        type="monotone" 
                        dataKey="value" 
                        name={measurementType.replace(/_/g, ' ')} 
                        stroke={chartColors[measurementType as keyof typeof chartColors] || '#8884d8'} 
                        activeDot={{ r: 8 }}
                      />
                    </RechartsLineChart>
                  ) : (
                    <BarChart
                      data={data}
                      margin={{ top: 20, right: 30, left: 20, bottom: 10 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis 
                        dataKey="formattedTime"
                        tick={{ fontSize: 12 }}
                        interval="preserveStartEnd"
                      />
                      <YAxis 
                        tick={{ fontSize: 12 }}
                        label={{ 
                          value: data[0]?.unit || '', 
                          angle: -90, 
                          position: 'insideLeft',
                          style: { textAnchor: 'middle' }
                        }}
                      />
                      <Tooltip 
                        formatter={(value: number) => [`${value} ${data[0]?.unit || ''}`, measurementType.replace(/_/g, ' ')]}
                      />
                      <Legend />
                      <Bar 
                        dataKey="value" 
                        name={measurementType.replace(/_/g, ' ')} 
                        fill={chartColors[measurementType as keyof typeof chartColors] || '#8884d8'} 
                      />
                    </BarChart>
                  )}
                </ResponsiveContainer>
              </div>
            </CardContent>
            <CardFooter className="text-sm text-muted-foreground">
              Last updated: {format(new Date(data[data.length - 1].timestamp), 'PPpp')}
            </CardFooter>
          </Card>
        ))
      )}
    </div>
  );

  const dataTab = (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-muted/50">
                <th className="text-left p-2">Type</th>
                <th className="text-left p-2">Value</th>
                <th className="text-left p-2">Unit</th>
                <th className="text-left p-2">Device</th>
                <th className="text-left p-2">Time</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {deviceData.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-muted-foreground">No data available</td>
                </tr>
              ) : (
                deviceData.map(item => (
                  <tr key={item.id} className="hover:bg-muted/50">
                    <td className="p-2">{item.measurement_type.replace(/_/g, ' ')}</td>
                    <td className="p-2">{item.value}</td>
                    <td className="p-2">{item.unit || '-'}</td>
                    <td className="p-2">{item.device_type}</td>
                    <td className="p-2">{format(new Date(item.timestamp), 'PPp')}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );

  const tabs = [
    {
      value: 'charts',
      label: 'Charts',
      icon: BarChart2,
      content: chartsTab
    },
    {
      value: 'filters',
      label: 'Filters',
      icon: LineChart,
      content: filtersTab
    },
    {
      value: 'data',
      label: 'Raw Data',
      icon: Smartphone,
      content: dataTab
    }
  ];

  return (
    <HealthMobileLayout
      title="Device Measurement Data"
      description="View and analyze your health data from connected measurement devices"
      icon={Smartphone}
      badges={[
        { label: 'Connected Devices', variant: 'secondary' },
        { label: `${deviceData.length} Measurements`, variant: 'outline' }
      ]}
      headerActions={filterControls}
    >
      <MobileHealthTabs tabs={tabs} defaultValue="charts" />
    </HealthMobileLayout>
  );
};

export default DeviceDataPage;
