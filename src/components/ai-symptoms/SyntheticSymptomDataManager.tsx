
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { useToast } from '@/hooks/use-toast';
import { 
  Database, 
  Brain, 
  Loader2, 
  Trash2, 
  Download, 
  BarChart3,
  Shield,
  Zap,
  Target
} from 'lucide-react';
import { SyntheticSymptomDataService } from '@/services/syntheticSymptomDataService';

export function SyntheticSymptomDataManager() {
  const { toast } = useToast();
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syntheticData, setSyntheticData] = useState<any[]>([]);
  const [statistics, setStatistics] = useState<any>(null);
  
  // Generation parameters
  const [dataCount, setDataCount] = useState(100);
  const [selectedEthnicities, setSelectedEthnicities] = useState<string[]>([]);
  const [selectedFitzpatrickTypes, setSelectedFitzpatrickTypes] = useState<string[]>([]);
  const [selectedSymptomCategories, setSelectedSymptomCategories] = useState<string[]>([]);
  
  const options = SyntheticSymptomDataService.getAvailableOptions();
  
  useEffect(() => {
    // Initialize with all options selected
    setSelectedEthnicities(options.ethnicities);
    setSelectedFitzpatrickTypes(options.fitzpatrickTypes);
    setSelectedSymptomCategories(options.symptomCategories);
    loadData();
  }, []);
  
  const loadData = async () => {
    setLoading(true);
    try {
      const [data, stats] = await Promise.all([
        SyntheticSymptomDataService.getSyntheticData(),
        SyntheticSymptomDataService.getStatistics()
      ]);
      setSyntheticData(data);
      setStatistics(stats);
    } catch (error) {
      toast({
        title: "Error loading data",
        description: "Failed to load synthetic symptom data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  const generateSyntheticData = async () => {
    if (selectedEthnicities.length === 0 || selectedFitzpatrickTypes.length === 0 || selectedSymptomCategories.length === 0) {
      toast({
        title: "Selection Required",
        description: "Please select at least one option from each category",
        variant: "destructive"
      });
      return;
    }
    
    setGenerating(true);
    try {
      const data = await SyntheticSymptomDataService.generateSyntheticData(
        dataCount,
        selectedEthnicities,
        selectedFitzpatrickTypes,
        selectedSymptomCategories
      );
      
      await SyntheticSymptomDataService.saveSyntheticData(data);
      
      toast({
        title: "Success",
        description: `Generated ${dataCount} synthetic symptom training records`,
      });
      
      await loadData();
    } catch (error) {
      toast({
        title: "Generation Failed",
        description: "Failed to generate synthetic symptom data",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };
  
  const handleEthnicityChange = (ethnicity: string, checked: boolean) => {
    if (checked) {
      setSelectedEthnicities([...selectedEthnicities, ethnicity]);
    } else {
      setSelectedEthnicities(selectedEthnicities.filter(e => e !== ethnicity));
    }
  };
  
  const handleFitzpatrickChange = (type: string, checked: boolean) => {
    if (checked) {
      setSelectedFitzpatrickTypes([...selectedFitzpatrickTypes, type]);
    } else {
      setSelectedFitzpatrickTypes(selectedFitzpatrickTypes.filter(t => t !== type));
    }
  };
  
  const handleSymptomCategoryChange = (category: string, checked: boolean) => {
    if (checked) {
      setSelectedSymptomCategories([...selectedSymptomCategories, category]);
    } else {
      setSelectedSymptomCategories(selectedSymptomCategories.filter(c => c !== category));
    }
  };
  
  const deleteAllData = async () => {
    if (!confirm('Are you sure you want to delete all synthetic symptom data? This action cannot be undone.')) {
      return;
    }
    
    setLoading(true);
    try {
      for (const item of syntheticData) {
        await SyntheticSymptomDataService.deleteSyntheticData(item.id);
      }
      
      toast({
        title: "Success",
        description: "All synthetic symptom data deleted",
      });
      
      await loadData();
    } catch (error) {
      toast({
        title: "Delete Failed",
        description: "Failed to delete synthetic symptom data",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };
  
  const exportData = () => {
    const dataStr = JSON.stringify(syntheticData, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    const exportFileDefaultName = `synthetic_symptom_data_${new Date().toISOString().split('T')[0]}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };
  
  if (loading && !statistics) {
    return (
      <div className="flex items-center justify-center p-8">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Database className="h-6 w-6 text-blue-600" />
        <div>
          <h2 className="text-xl font-semibold">Synthetic Symptom Training Data</h2>
          <p className="text-sm text-muted-foreground">
            Generate MedAlpaca + PyTorch compatible synthetic symptom data for ML training
          </p>
        </div>
      </div>
      
      <Alert>
        <Shield className="h-4 w-4" />
        <AlertDescription>
          This feature is restricted to Super Users only. All generated data includes fairness compliance 
          and demographic balancing across ethnicities, Fitzpatrick skin types, and age ranges.
        </AlertDescription>
      </Alert>
      
      <Tabs defaultValue="generate" className="w-full">
        <TabsList className="grid grid-cols-3 w-full">
          <TabsTrigger value="generate">Generate Data</TabsTrigger>
          <TabsTrigger value="statistics">Statistics</TabsTrigger>
          <TabsTrigger value="management">Data Management</TabsTrigger>
        </TabsList>
        
        <TabsContent value="generate" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Brain className="h-5 w-5" />
                MedAlpaca + PyTorch Synthetic Data Generation
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="dataCount">Number of Records</Label>
                  <Input
                    id="dataCount"
                    type="number"
                    value={dataCount}
                    onChange={(e) => setDataCount(Number(e.target.value))}
                    min={1}
                    max={10000}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Features</Label>
                  <div className="flex flex-wrap gap-2">
                    {options.modifiers.map(modifier => (
                      <Badge key={modifier} variant="secondary" className="text-xs">
                        {modifier.replace(/_/g, ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
              
              <div className="space-y-4">
                <div>
                  <Label className="text-base font-medium">Ethnicities</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                    {options.ethnicities.map(ethnicity => (
                      <div key={ethnicity} className="flex items-center space-x-2">
                        <Checkbox
                          id={`ethnicity-${ethnicity}`}
                          checked={selectedEthnicities.includes(ethnicity)}
                          onCheckedChange={(checked) => handleEthnicityChange(ethnicity, checked as boolean)}
                        />
                        <Label htmlFor={`ethnicity-${ethnicity}`} className="text-sm">
                          {ethnicity}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <Label className="text-base font-medium">Fitzpatrick Skin Types</Label>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-2 mt-2">
                    {options.fitzpatrickTypes.map(type => (
                      <div key={type} className="flex items-center space-x-2">
                        <Checkbox
                          id={`fitzpatrick-${type}`}
                          checked={selectedFitzpatrickTypes.includes(type)}
                          onCheckedChange={(checked) => handleFitzpatrickChange(type, checked as boolean)}
                        />
                        <Label htmlFor={`fitzpatrick-${type}`} className="text-sm">
                          Type {type}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
                
                <div>
                  <Label className="text-base font-medium">Symptom Categories</Label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                    {options.symptomCategories.map(category => (
                      <div key={category} className="flex items-center space-x-2">
                        <Checkbox
                          id={`category-${category}`}
                          checked={selectedSymptomCategories.includes(category)}
                          onCheckedChange={(checked) => handleSymptomCategoryChange(category, checked as boolean)}
                        />
                        <Label htmlFor={`category-${category}`} className="text-sm capitalize">
                          {category}
                        </Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              
              <Button 
                onClick={generateSyntheticData} 
                disabled={generating}
                className="w-full"
                size="lg"
              >
                {generating ? (
                  <>
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    Generating Synthetic Data...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4 mr-2" />
                    Generate Synthetic Symptom Data
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
        
        <TabsContent value="statistics" className="space-y-4">
          {statistics ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5" />
                    Generation Statistics
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="text-center">
                      <div className="text-3xl font-bold text-blue-600">{statistics.total}</div>
                      <div className="text-sm text-muted-foreground">Total Synthetic Records</div>
                    </div>
                    
                    <div className="space-y-2">
                      <h4 className="font-medium">Age Distribution</h4>
                      {Object.entries(statistics.byAgeRange).map(([range, count]) => (
                        <div key={range} className="flex justify-between items-center">
                          <span className="text-sm">{range}</span>
                          <div className="flex items-center gap-2">
                            <Progress value={(Number(count) / statistics.total) * 100} className="w-20" />
                            <span className="text-sm font-medium">{String(count)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card>
                <CardHeader>
                  <CardTitle>Demographic Distribution</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-2">Top Ethnicities</h4>
                      <div className="space-y-1">
                        {Object.entries(statistics.byEthnicity)
                          .sort(([,a], [,b]) => (Number(b)) - (Number(a)))
                          .slice(0, 5)
                          .map(([ethnicity, count]) => (
                            <div key={ethnicity} className="flex justify-between text-sm">
                              <span>{ethnicity}</span>
                              <span className="font-medium">{String(count)}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                    
                    <div>
                      <h4 className="font-medium mb-2">Top Symptom Categories</h4>
                      <div className="space-y-1">
                        {Object.entries(statistics.bySymptomCategory)
                          .sort(([,a], [,b]) => (Number(b)) - (Number(a)))
                          .slice(0, 5)
                          .map(([category, count]) => (
                            <div key={category} className="flex justify-between text-sm">
                              <span className="capitalize">{category}</span>
                              <span className="font-medium">{String(count)}</span>
                            </div>
                          ))}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-8">
                <p className="text-muted-foreground">No data available. Generate some synthetic data first.</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
        
        <TabsContent value="management" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5" />
                Data Management
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex gap-2">
                  <Button onClick={exportData} variant="outline" disabled={syntheticData.length === 0}>
                    <Download className="h-4 w-4 mr-2" />
                    Export Data (JSON)
                  </Button>
                  <Button onClick={deleteAllData} variant="destructive" disabled={syntheticData.length === 0}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete All Data
                  </Button>
                </div>
                
                <div className="text-sm text-muted-foreground">
                  <p>Current dataset: {syntheticData.length} records</p>
                  <p>Last updated: {syntheticData.length > 0 ? new Date(syntheticData[0].created_at).toLocaleDateString() : 'Never'}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
