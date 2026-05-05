import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { CheckCircle, XCircle, AlertTriangle, TrendingUp, Download } from "lucide-react";
import { fetchValidations, fetchThresholds, type ValidationRecord, type BlandAltmanStats, type ValidationThreshold } from "@/services/monitoringService";
import BlandAltmanChart from "./components/BlandAltmanChart";

const BIOMARKERS = [
  { value: 'all', label: 'All Biomarkers' },
  { value: 'hemoglobin', label: 'Hemoglobin' },
  { value: 'spo2', label: 'SpO2' },
  { value: 'glucose', label: 'Blood Glucose' },
  { value: 'heart_rate', label: 'Heart Rate' },
  { value: 'blood_pressure_systolic', label: 'Systolic BP' },
  { value: 'blood_pressure_diastolic', label: 'Diastolic BP' },
  { value: 'respiratory_rate', label: 'Respiratory Rate' },
  { value: 'hrv', label: 'HRV' },
];

const ValidationDashboard = () => {
  const [validations, setValidations] = useState<ValidationRecord[]>([]);
  const [stats, setStats] = useState<BlandAltmanStats | null>(null);
  const [thresholds, setThresholds] = useState<ValidationThreshold[]>([]);
  const [selectedBiomarker, setSelectedBiomarker] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    loadData();
    loadThresholds();
  }, [selectedBiomarker, selectedStatus]);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const filters: any = { compute_stats: true, limit: 200 };
      if (selectedBiomarker !== 'all') filters.biomarker_name = selectedBiomarker;
      if (selectedStatus !== 'all') filters.status = selectedStatus;

      const data = await fetchValidations(filters);
      setValidations(data.validations);
      setStats(data.stats || null);
    } catch (error) {
      console.error("Error loading validations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadThresholds = async () => {
    try {
      const data = await fetchThresholds();
      setThresholds(data);
    } catch (error) {
      console.error("Error loading thresholds:", error);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'confirmed': return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'rejected': return <XCircle className="h-4 w-4 text-red-500" />;
      case 'flagged': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      default: return <TrendingUp className="h-4 w-4 text-blue-500" />;
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      confirmed: 'default',
      rejected: 'destructive',
      flagged: 'secondary',
      pending: 'outline',
    };
    return <Badge variant={variants[status] || 'outline'}>{status}</Badge>;
  };

  const summaryStats = {
    total: validations.length,
    confirmed: validations.filter(v => v.status === 'confirmed').length,
    rejected: validations.filter(v => v.status === 'rejected').length,
    flagged: validations.filter(v => v.status === 'flagged').length,
    pending: validations.filter(v => v.status === 'pending').length,
    withinThreshold: validations.filter(v => v.within_threshold).length,
  };

  const exportData = () => {
    const csvContent = [
      ['Biomarker', 'AI Value', 'Device Value', 'Difference', 'Status', 'Within Threshold', 'Date'].join(','),
      ...validations.map(v => [
        v.biomarker_name,
        v.screening_value,
        v.device_value,
        v.difference.toFixed(2),
        v.status,
        v.within_threshold ? 'Yes' : 'No',
        new Date(v.created_at).toISOString()
      ].join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `validations_${selectedBiomarker}_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
  };

  return (
    <div className="space-y-6">
      {/* Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Total</p>
            <p className="text-2xl font-bold">{summaryStats.total}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Confirmed</p>
            <p className="text-2xl font-bold text-green-600">{summaryStats.confirmed}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Rejected</p>
            <p className="text-2xl font-bold text-red-600">{summaryStats.rejected}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Flagged</p>
            <p className="text-2xl font-bold text-yellow-600">{summaryStats.flagged}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Pending</p>
            <p className="text-2xl font-bold text-blue-600">{summaryStats.pending}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground">Within Threshold</p>
            <p className="text-2xl font-bold">
              {summaryStats.total > 0 
                ? `${((summaryStats.withinThreshold / summaryStats.total) * 100).toFixed(1)}%`
                : '0%'}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <Select value={selectedBiomarker} onValueChange={setSelectedBiomarker}>
              <SelectTrigger className="w-full sm:w-[200px]">
                <SelectValue placeholder="Select biomarker" />
              </SelectTrigger>
              <SelectContent>
                {BIOMARKERS.map((bio) => (
                  <SelectItem key={bio.value} value={bio.value}>{bio.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            <Select value={selectedStatus} onValueChange={setSelectedStatus}>
              <SelectTrigger className="w-full sm:w-[150px]">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Status</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="confirmed">Confirmed</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="flagged">Flagged</SelectItem>
              </SelectContent>
            </Select>

            <Button variant="outline" onClick={exportData} className="ml-auto">
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Bland-Altman Chart */}
        {stats && (
          <Card>
            <CardHeader>
              <CardTitle>Bland-Altman Analysis</CardTitle>
              <CardDescription>Agreement between AI predictions and device readings</CardDescription>
            </CardHeader>
            <CardContent>
              <BlandAltmanChart validations={validations} stats={stats} />
            </CardContent>
          </Card>
        )}

        {/* Stats Summary */}
        {stats && (
          <Card>
            <CardHeader>
              <CardTitle>Statistical Summary</CardTitle>
              <CardDescription>Validation metrics for {selectedBiomarker === 'all' ? 'all biomarkers' : selectedBiomarker}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Mean Bias</p>
                  <p className="text-xl font-bold">{stats.mean_bias.toFixed(3)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Std Deviation</p>
                  <p className="text-xl font-bold">{stats.std_deviation.toFixed(3)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Upper LoA (95%)</p>
                  <p className="text-xl font-bold">{stats.upper_loa.toFixed(3)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Lower LoA (95%)</p>
                  <p className="text-xl font-bold">{stats.lower_loa.toFixed(3)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">Correlation (r)</p>
                  <p className="text-xl font-bold">{stats.correlation_coefficient.toFixed(3)}</p>
                </div>
                <div className="p-3 rounded-lg bg-muted/50">
                  <p className="text-sm text-muted-foreground">MAE</p>
                  <p className="text-xl font-bold">{stats.mean_absolute_error.toFixed(3)}</p>
                </div>
              </div>
              <p className="text-sm text-muted-foreground text-center">
                Based on {stats.n_pairs} validation pairs
              </p>
            </CardContent>
          </Card>
        )}
      </div>

      {/* Validations Table */}
      <Card>
        <CardHeader>
          <CardTitle>Validation History</CardTitle>
          <CardDescription>Recent validation records</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Biomarker</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">AI Value</TableHead>
                  <TableHead className="text-right hidden sm:table-cell">Device Value</TableHead>
                  <TableHead className="text-right">Difference</TableHead>
                  <TableHead className="hidden md:table-cell">Threshold</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="hidden lg:table-cell">Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {validations.slice(0, 50).map((validation) => (
                  <TableRow key={validation.id}>
                    <TableCell className="font-medium">{validation.biomarker_name}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{validation.screening_value.toFixed(2)}</TableCell>
                    <TableCell className="text-right hidden sm:table-cell">{validation.device_value.toFixed(2)}</TableCell>
                    <TableCell className={`text-right ${!validation.within_threshold ? 'text-destructive font-medium' : ''}`}>
                      {validation.difference > 0 ? '+' : ''}{validation.difference.toFixed(2)}
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      <Badge variant={validation.within_threshold ? "default" : "destructive"}>
                        {validation.within_threshold ? '✓' : '✗'}
                      </Badge>
                    </TableCell>
                    <TableCell>{getStatusBadge(validation.status)}</TableCell>
                    <TableCell className="hidden lg:table-cell text-muted-foreground">
                      {new Date(validation.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ValidationDashboard;
