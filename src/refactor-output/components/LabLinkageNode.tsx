import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Database, Link2, Scan, Calendar, Plus, Edit, Trash2, Upload, FileSpreadsheet } from 'lucide-react';
import { useAIBVM, AIBVMComprehensiveBiomarker } from '@/hooks/aibvm/useAIBVM';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/components/ui/use-toast';
import Papa from 'papaparse';

export const LabLinkageNode: React.FC = () => {
  const { 
    createLabData, 
    fetchLabData, 
    fetchParticipants, 
    createComprehensiveBiomarker,
    fetchComprehensiveBiomarkers,
    updateComprehensiveBiomarker,
    isLoading 
  } = useAIBVM();
  
  const [participants, setParticipants] = useState([]);
  const [labData, setLabData] = useState([]);
  const [comprehensiveBiomarkers, setComprehensiveBiomarkers] = useState<AIBVMComprehensiveBiomarker[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const { toast } = useToast();
  
  const [formData, setFormData] = useState({
    study_id: '',
    lab_sample_id: '',
    lab_timestamp: '',
    biomarker_type: '',
    lab_reference_value: '',
    lab_method: '',
    lab_facility: '',
    lab_technician: '',
    quality_control_passed: true
  });

  const [comprehensiveFormData, setComprehensiveFormData] = useState({
    study_id: '',
    biomarker_type: 'ALL',
    measurement_timestamp: '',
    
    // Vital Signs
    heart_rate: '',
    respiration_rate: '',
    blood_pressure_systolic: '',
    blood_pressure_diastolic: '',
    spo2: '',
    temperature: '',
    
    // Blood Biomarkers
    hemoglobin: '',
    hematocrit: '',
    hba1c: '',
    blood_glucose: '',
    total_cholesterol: '',
    hdl_cholesterol: '',
    ldl_cholesterol: '',
    triglycerides: '',
    bilirubin: '',
    albumin: '',
    creatinine: '',
    blood_urea_nitrogen: '',
    
    // Additional Biomarkers
    melanin_index: '',
    stpi_score: '',
    custom_biomarker_index: '',
    
    // Metadata
    measurement_method: '',
    device_id: '',
    lab_facility: '',
    lab_technician: '',
    quality_control_passed: true,
    confidence_score: '85',
    
    // Lab Reference Data
    lab_sample_id: '',
    lab_timestamp: '',
    
    notes: ''
  });

  useEffect(() => {
    loadParticipants();
    loadLabData();
    loadComprehensiveBiomarkers();
  }, []);

  const loadParticipants = async () => {
    const data = await fetchParticipants();
    setParticipants(data);
  };

  const loadLabData = async () => {
    const data = await fetchLabData();
    setLabData(data);
  };

  const loadComprehensiveBiomarkers = async () => {
    const data = await fetchComprehensiveBiomarkers();
    setComprehensiveBiomarkers(data);
  };

  const biomarkerTypes = [
    'ALL',
    'heart_rate',
    'respiration_rate',
    'spO2',
    'systolic_bp',
    'diastolic_bp',
    'hemoglobin',
    'hbA1c',
    'cholesterol_total',
    'bilirubin',
    'blood_glucose'
  ];

  const labMethods = [
    'Spectrophotometry',
    'HPLC',
    'Immunoassay',
    'Point-of-Care',
    'Complete Blood Count',
    'Chemistry Panel',
    'Oscillometric',
    'Manual Blood Pressure'
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await createLabData({
        ...formData,
        lab_reference_value: parseFloat(formData.lab_reference_value) || undefined,
        lab_timestamp: formData.lab_timestamp ? new Date(formData.lab_timestamp).toISOString() : undefined
      });

      // Reset form
      setFormData({
        study_id: '',
        lab_sample_id: '',
        lab_timestamp: '',
        biomarker_type: '',
        lab_reference_value: '',
        lab_method: '',
        lab_facility: '',
        lab_technician: '',
        quality_control_passed: true
      });

      loadLabData();
    } catch (error) {
      console.error('Error linking lab data:', error);
    }
  };

  const handleComprehensiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const biomarkerData = {
        study_id: comprehensiveFormData.study_id,
        biomarker_type: comprehensiveFormData.biomarker_type,
        measurement_timestamp: comprehensiveFormData.measurement_timestamp || new Date().toISOString(),
        
        // Convert string values to numbers where applicable
        ...(comprehensiveFormData.heart_rate && { heart_rate: parseFloat(comprehensiveFormData.heart_rate) }),
        ...(comprehensiveFormData.respiration_rate && { respiration_rate: parseFloat(comprehensiveFormData.respiration_rate) }),
        ...(comprehensiveFormData.blood_pressure_systolic && { blood_pressure_systolic: parseFloat(comprehensiveFormData.blood_pressure_systolic) }),
        ...(comprehensiveFormData.blood_pressure_diastolic && { blood_pressure_diastolic: parseFloat(comprehensiveFormData.blood_pressure_diastolic) }),
        ...(comprehensiveFormData.spo2 && { spo2: parseFloat(comprehensiveFormData.spo2) }),
        ...(comprehensiveFormData.temperature && { temperature: parseFloat(comprehensiveFormData.temperature) }),
        
        ...(comprehensiveFormData.hemoglobin && { hemoglobin: parseFloat(comprehensiveFormData.hemoglobin) }),
        ...(comprehensiveFormData.hematocrit && { hematocrit: parseFloat(comprehensiveFormData.hematocrit) }),
        ...(comprehensiveFormData.hba1c && { hba1c: parseFloat(comprehensiveFormData.hba1c) }),
        ...(comprehensiveFormData.blood_glucose && { blood_glucose: parseFloat(comprehensiveFormData.blood_glucose) }),
        ...(comprehensiveFormData.total_cholesterol && { total_cholesterol: parseFloat(comprehensiveFormData.total_cholesterol) }),
        ...(comprehensiveFormData.hdl_cholesterol && { hdl_cholesterol: parseFloat(comprehensiveFormData.hdl_cholesterol) }),
        ...(comprehensiveFormData.ldl_cholesterol && { ldl_cholesterol: parseFloat(comprehensiveFormData.ldl_cholesterol) }),
        ...(comprehensiveFormData.triglycerides && { triglycerides: parseFloat(comprehensiveFormData.triglycerides) }),
        ...(comprehensiveFormData.bilirubin && { bilirubin: parseFloat(comprehensiveFormData.bilirubin) }),
        ...(comprehensiveFormData.albumin && { albumin: parseFloat(comprehensiveFormData.albumin) }),
        ...(comprehensiveFormData.creatinine && { creatinine: parseFloat(comprehensiveFormData.creatinine) }),
        ...(comprehensiveFormData.blood_urea_nitrogen && { blood_urea_nitrogen: parseFloat(comprehensiveFormData.blood_urea_nitrogen) }),
        
        ...(comprehensiveFormData.melanin_index && { melanin_index: parseFloat(comprehensiveFormData.melanin_index) }),
        ...(comprehensiveFormData.stpi_score && { stpi_score: parseFloat(comprehensiveFormData.stpi_score) }),
        ...(comprehensiveFormData.custom_biomarker_index && { custom_biomarker_index: parseFloat(comprehensiveFormData.custom_biomarker_index) }),
        
        measurement_method: comprehensiveFormData.measurement_method || undefined,
        device_id: comprehensiveFormData.device_id || undefined,
        lab_facility: comprehensiveFormData.lab_facility || undefined,
        lab_technician: comprehensiveFormData.lab_technician || undefined,
        quality_control_passed: comprehensiveFormData.quality_control_passed,
        confidence_score: parseInt(comprehensiveFormData.confidence_score) || 85,
        
        lab_sample_id: comprehensiveFormData.lab_sample_id || undefined,
        lab_timestamp: comprehensiveFormData.lab_timestamp ? new Date(comprehensiveFormData.lab_timestamp).toISOString() : undefined,
        lab_reference_values: {},
        lab_methods: {},
        processing_metadata: {},
        notes: comprehensiveFormData.notes || undefined
      };

      if (editingId) {
        await updateComprehensiveBiomarker(editingId, biomarkerData);
        setEditingId(null);
      } else {
        await createComprehensiveBiomarker(biomarkerData);
      }

      // Reset form
      setComprehensiveFormData({
        study_id: '',
        biomarker_type: 'ALL',
        measurement_timestamp: '',
        heart_rate: '',
        respiration_rate: '',
        blood_pressure_systolic: '',
        blood_pressure_diastolic: '',
        spo2: '',
        temperature: '',
        hemoglobin: '',
        hematocrit: '',
        hba1c: '',
        blood_glucose: '',
        total_cholesterol: '',
        hdl_cholesterol: '',
        ldl_cholesterol: '',
        triglycerides: '',
        bilirubin: '',
        albumin: '',
        creatinine: '',
        blood_urea_nitrogen: '',
        melanin_index: '',
        stpi_score: '',
        custom_biomarker_index: '',
        measurement_method: '',
        device_id: '',
        lab_facility: '',
        lab_technician: '',
        quality_control_passed: true,
        confidence_score: '85',
        lab_sample_id: '',
        lab_timestamp: '',
        notes: ''
      });

      loadComprehensiveBiomarkers();
    } catch (error) {
      console.error('Error creating comprehensive biomarker data:', error);
    }
  };

  const handleEdit = (biomarker: AIBVMComprehensiveBiomarker) => {
    setEditingId(biomarker.id);
    setComprehensiveFormData({
      study_id: biomarker.study_id,
      biomarker_type: biomarker.biomarker_type,
      measurement_timestamp: biomarker.measurement_timestamp?.slice(0, 16) || '',
      heart_rate: biomarker.heart_rate?.toString() || '',
      respiration_rate: biomarker.respiration_rate?.toString() || '',
      blood_pressure_systolic: biomarker.blood_pressure_systolic?.toString() || '',
      blood_pressure_diastolic: biomarker.blood_pressure_diastolic?.toString() || '',
      spo2: biomarker.spo2?.toString() || '',
      temperature: biomarker.temperature?.toString() || '',
      hemoglobin: biomarker.hemoglobin?.toString() || '',
      hematocrit: biomarker.hematocrit?.toString() || '',
      hba1c: biomarker.hba1c?.toString() || '',
      blood_glucose: biomarker.blood_glucose?.toString() || '',
      total_cholesterol: biomarker.total_cholesterol?.toString() || '',
      hdl_cholesterol: biomarker.hdl_cholesterol?.toString() || '',
      ldl_cholesterol: biomarker.ldl_cholesterol?.toString() || '',
      triglycerides: biomarker.triglycerides?.toString() || '',
      bilirubin: biomarker.bilirubin?.toString() || '',
      albumin: biomarker.albumin?.toString() || '',
      creatinine: biomarker.creatinine?.toString() || '',
      blood_urea_nitrogen: biomarker.blood_urea_nitrogen?.toString() || '',
      melanin_index: biomarker.melanin_index?.toString() || '',
      stpi_score: biomarker.stpi_score?.toString() || '',
      custom_biomarker_index: biomarker.custom_biomarker_index?.toString() || '',
      measurement_method: biomarker.measurement_method || '',
      device_id: biomarker.device_id || '',
      lab_facility: biomarker.lab_facility || '',
      lab_technician: biomarker.lab_technician || '',
      quality_control_passed: biomarker.quality_control_passed,
      confidence_score: biomarker.confidence_score?.toString() || '85',
      lab_sample_id: biomarker.lab_sample_id || '',
      lab_timestamp: biomarker.lab_timestamp?.slice(0, 16) || '',
      notes: biomarker.notes || ''
    });
  };

  const generateSampleId = () => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 6);
    setFormData(prev => ({ ...prev, lab_sample_id: `LAB-${timestamp}-${random}` }));
  };

  const generateComprehensiveSampleId = () => {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substr(2, 6);
    setComprehensiveFormData(prev => ({ ...prev, lab_sample_id: `COMP-LAB-${timestamp}-${random}` }));
  };

  const handleExcelUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    try {
      // Use PapaParse for CSV; for xlsx, inform user to convert to CSV
      const fileExt = file.name.split('.').pop()?.toLowerCase();
      if (fileExt === 'xlsx' || fileExt === 'xls') {
        toast({
          title: "Excel Format Not Supported",
          description: "Please convert your Excel file to CSV format before uploading.",
          variant: "destructive"
        });
        setIsUploading(false);
        return;
      }

      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: async (results) => {
          const jsonData = results.data as any[];
      
      // Map Excel columns to our database fields
      const mappedData = jsonData.map((row: any) => {
        const timestamp = new Date().toISOString();
        const sampleId = `EXCEL-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;
        
        return {
          study_id: row['Study ID'] || row['study_id'] || '',
          biomarker_type: 'ALL',
          measurement_timestamp: row['Measurement Timestamp'] || row['measurement_timestamp'] || timestamp,
          
          // Vital Signs
          heart_rate: parseFloat(row['Heart Rate'] || row['heart_rate']) || undefined,
          respiration_rate: parseFloat(row['Respiration Rate'] || row['respiration_rate']) || undefined,
          blood_pressure_systolic: parseFloat(row['Blood Pressure Systolic'] || row['blood_pressure_systolic'] || row['Systolic BP']) || undefined,
          blood_pressure_diastolic: parseFloat(row['Blood Pressure Diastolic'] || row['blood_pressure_diastolic'] || row['Diastolic BP']) || undefined,
          spo2: parseFloat(row['SpO2'] || row['spo2'] || row['Oxygen Saturation']) || undefined,
          temperature: parseFloat(row['Temperature'] || row['temperature']) || undefined,
          
          // Blood Biomarkers
          hemoglobin: parseFloat(row['Hemoglobin'] || row['hemoglobin'] || row['Hb']) || undefined,
          hematocrit: parseFloat(row['Hematocrit'] || row['hematocrit'] || row['Hct']) || undefined,
          hba1c: parseFloat(row['HbA1c'] || row['hba1c'] || row['HbA1C']) || undefined,
          blood_glucose: parseFloat(row['Blood Glucose'] || row['blood_glucose'] || row['Glucose']) || undefined,
          total_cholesterol: parseFloat(row['Total Cholesterol'] || row['total_cholesterol'] || row['Cholesterol']) || undefined,
          hdl_cholesterol: parseFloat(row['HDL Cholesterol'] || row['hdl_cholesterol'] || row['HDL']) || undefined,
          ldl_cholesterol: parseFloat(row['LDL Cholesterol'] || row['ldl_cholesterol'] || row['LDL']) || undefined,
          triglycerides: parseFloat(row['Triglycerides'] || row['triglycerides'] || row['TG']) || undefined,
          bilirubin: parseFloat(row['Bilirubin'] || row['bilirubin']) || undefined,
          albumin: parseFloat(row['Albumin'] || row['albumin']) || undefined,
          creatinine: parseFloat(row['Creatinine'] || row['creatinine']) || undefined,
          blood_urea_nitrogen: parseFloat(row['Blood Urea Nitrogen'] || row['blood_urea_nitrogen'] || row['BUN']) || undefined,
          
          // Additional Biomarkers
          melanin_index: parseFloat(row['Melanin Index'] || row['melanin_index']) || undefined,
          stpi_score: parseFloat(row['STPI Score'] || row['stpi_score']) || undefined,
          custom_biomarker_index: parseFloat(row['Custom Biomarker Index'] || row['custom_biomarker_index']) || undefined,
          
          // Metadata
          measurement_method: row['Measurement Method'] || row['measurement_method'] || 'Excel Import',
          device_id: row['Device ID'] || row['device_id'] || undefined,
          lab_facility: row['Lab Facility'] || row['lab_facility'] || undefined,
          lab_technician: row['Lab Technician'] || row['lab_technician'] || undefined,
          quality_control_passed: row['Quality Control Passed'] !== false && row['quality_control_passed'] !== false,
          confidence_score: parseInt(row['Confidence Score'] || row['confidence_score']) || 85,
          
          // Lab Reference Data
          lab_sample_id: row['Lab Sample ID'] || row['lab_sample_id'] || sampleId,
          lab_timestamp: row['Lab Timestamp'] || row['lab_timestamp'] || timestamp,
          lab_reference_values: {},
          lab_methods: {},
          processing_metadata: { source: 'excel_import', filename: file.name },
          notes: row['Notes'] || row['notes'] || undefined
        };
      });

      // Process each row
          let successCount = 0;
          let errorCount = 0;
          
          for (const data of mappedData) {
            try {
              await createComprehensiveBiomarker(data);
              successCount++;
            } catch (error) {
              console.error('Error importing row:', error);
              errorCount++;
            }
          }

          toast({
            title: "CSV Import Complete",
            description: `Successfully imported ${successCount} records. ${errorCount > 0 ? `${errorCount} errors encountered.` : ''}`,
            variant: errorCount > 0 ? "destructive" : "default"
          });

          loadComprehensiveBiomarkers();
          setIsUploading(false);
          if (event.target) event.target.value = '';
        },
        error: (error) => {
          console.error('Error processing CSV file:', error);
          toast({
            title: "Import Error",
            description: "Failed to process CSV file. Please check the format and try again.",
            variant: "destructive"
          });
          setIsUploading(false);
          if (event.target) event.target.value = '';
        }
      });
    } catch (error) {
      console.error('Error processing file:', error);
      setIsUploading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Node Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5 text-primary" />
            Node 3: Lab Linkage & Reference Data
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
            <div>
              <strong>Inputs:</strong> Study ID, Lab Sample ID, Lab Timestamp, Lab Reference Value
            </div>
            <div>
              <strong>Processing:</strong> API/Scan integration, Data validation, Quality control checks
            </div>
            <div>
              <strong>Outputs:</strong> Linked Lab Data (JSON), Reference values for validation
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="individual" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="individual">Individual Biomarkers</TabsTrigger>
          <TabsTrigger value="comprehensive">Comprehensive (ALL)</TabsTrigger>
        </TabsList>

        <TabsContent value="individual">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Individual Lab Data Entry Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="h-4 w-4" />
                  Link Individual Lab Reference Data
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label htmlFor="study_id">Participant Study ID *</Label>
                    <Select
                      value={formData.study_id}
                      onValueChange={(value) => setFormData(prev => ({ ...prev, study_id: value }))}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select study ID" />
                      </SelectTrigger>
                      <SelectContent>
                        {participants.map((participant: any) => (
                          <SelectItem key={participant.id} value={participant.study_id}>
                            {participant.study_id} - {participant.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="lab_sample_id">Lab Sample ID *</Label>
                    <div className="flex gap-2">
                      <Input
                        id="lab_sample_id"
                        value={formData.lab_sample_id}
                        onChange={(e) => setFormData(prev => ({ ...prev, lab_sample_id: e.target.value }))}
                        placeholder="e.g., LAB-1234567890-abc123"
                        required
                      />
                      <Button type="button" variant="outline" onClick={generateSampleId}>
                        <Scan className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="biomarker_type">Biomarker Type *</Label>
                      <Select
                        value={formData.biomarker_type}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, biomarker_type: value }))}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select biomarker" />
                        </SelectTrigger>
                        <SelectContent>
                          {biomarkerTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type === 'ALL' ? 'ALL BIOMARKERS' : type.replace('_', ' ').toUpperCase()}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="lab_reference_value">Reference Value *</Label>
                      <Input
                        id="lab_reference_value"
                        type="number"
                        step="0.01"
                        value={formData.lab_reference_value}
                        onChange={(e) => setFormData(prev => ({ ...prev, lab_reference_value: e.target.value }))}
                        placeholder="e.g., 72.5"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="lab_timestamp">Lab Collection Time</Label>
                    <Input
                      id="lab_timestamp"
                      type="datetime-local"
                      value={formData.lab_timestamp}
                      onChange={(e) => setFormData(prev => ({ ...prev, lab_timestamp: e.target.value }))}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="lab_method">Lab Method</Label>
                      <Select
                        value={formData.lab_method}
                        onValueChange={(value) => setFormData(prev => ({ ...prev, lab_method: value }))}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select method" />
                        </SelectTrigger>
                        <SelectContent>
                          {labMethods.map((method) => (
                            <SelectItem key={method} value={method}>
                              {method}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="lab_facility">Lab Facility</Label>
                      <Input
                        id="lab_facility"
                        value={formData.lab_facility}
                        onChange={(e) => setFormData(prev => ({ ...prev, lab_facility: e.target.value }))}
                        placeholder="e.g., LabCorp, Quest Diagnostics"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="lab_technician">Lab Technician</Label>
                    <Input
                      id="lab_technician"
                      value={formData.lab_technician}
                      onChange={(e) => setFormData(prev => ({ ...prev, lab_technician: e.target.value }))}
                      placeholder="Technician name or ID"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="qc_passed"
                      checked={formData.quality_control_passed}
                      onChange={(e) => setFormData(prev => ({ ...prev, quality_control_passed: e.target.checked }))}
                      className="rounded"
                    />
                    <Label htmlFor="qc_passed">Quality Control Passed</Label>
                  </div>

                  <Button type="submit" disabled={isLoading} className="w-full">
                    {isLoading ? 'Linking...' : 'Link Lab Data'}
                  </Button>
                </form>
              </CardContent>
            </Card>

            {/* Individual Lab Data Records */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  Linked Lab References
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {labData.map((lab: any) => (
                    <div key={lab.id} className="p-3 border rounded-lg space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="font-medium">
                          {lab.biomarker_type === 'ALL' ? 'ALL BIOMARKERS' : lab.biomarker_type.replace('_', ' ').toUpperCase()}
                        </div>
                        <Badge variant={lab.quality_control_passed ? 'default' : 'destructive'}>
                          {lab.quality_control_passed ? 'QC Pass' : 'QC Fail'}
                        </Badge>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-sm text-muted-foreground">
                        <div>Sample: {lab.lab_sample_id}</div>
                        <div>Value: {lab.lab_reference_value}</div>
                        <div>Method: {lab.lab_method || 'N/A'}</div>
                        <div>Facility: {lab.lab_facility || 'N/A'}</div>
                      </div>
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Calendar className="h-3 w-3" />
                        {lab.lab_timestamp ? 
                          new Date(lab.lab_timestamp).toLocaleString() : 
                          new Date(lab.created_at).toLocaleString()
                        }
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Study: {lab.study_id.split('-')[1]}
                      </div>
                    </div>
                  ))}
                  {labData.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      No lab data linked yet
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="comprehensive">
          <div className="space-y-6">
            {/* Excel Upload Section */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-4 w-4" />
                  Bulk Import from Excel
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="excel-upload">Upload Excel File (.xlsx, .xls)</Label>
                    <div className="flex items-center gap-4 mt-2">
                      <div className="flex-1">
                        <Input
                          id="excel-upload"
                          type="file"
                          accept=".xlsx,.xls"
                          onChange={handleExcelUpload}
                          disabled={isUploading}
                          className="cursor-pointer"
                        />
                      </div>
                      <Button type="button" variant="outline" size="sm" disabled={isUploading}>
                        <FileSpreadsheet className="h-4 w-4 mr-2" />
                        {isUploading ? 'Processing...' : 'Upload Excel'}
                      </Button>
                    </div>
                  </div>
                  
                  <div className="bg-muted p-4 rounded-lg">
                    <h4 className="font-medium mb-2">Expected Excel Columns:</h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                      <div>• Study ID</div>
                      <div>• Heart Rate</div>
                      <div>• Respiration Rate</div>
                      <div>• Blood Pressure Systolic</div>
                      <div>• Blood Pressure Diastolic</div>
                      <div>• SpO2</div>
                      <div>• Temperature</div>
                      <div>• Hemoglobin</div>
                      <div>• Hematocrit</div>
                      <div>• HbA1c</div>
                      <div>• Blood Glucose</div>
                      <div>• Total Cholesterol</div>
                      <div>• HDL Cholesterol</div>
                      <div>• LDL Cholesterol</div>
                      <div>• Triglycerides</div>
                      <div>• Bilirubin</div>
                      <div>• Albumin</div>
                      <div>• Creatinine</div>
                      <div>• Blood Urea Nitrogen</div>
                      <div>• Melanin Index</div>
                      <div>• STPI Score</div>
                      <div>• Lab Facility</div>
                      <div>• Lab Technician</div>
                      <div>• Notes</div>
                    </div>
                    <p className="text-xs text-muted-foreground mt-2">
                      Column names are flexible - the system will try to match common variations.
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Comprehensive Biomarkers Form */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Plus className="h-4 w-4" />
                  {editingId ? 'Edit' : 'Add'} Comprehensive Biomarker Data (ALL)
                </CardTitle>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleComprehensiveSubmit} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <Label htmlFor="comp_study_id">Participant Study ID *</Label>
                      <Select
                        value={comprehensiveFormData.study_id}
                        onValueChange={(value) => setComprehensiveFormData(prev => ({ ...prev, study_id: value }))}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Select study ID" />
                        </SelectTrigger>
                        <SelectContent>
                          {participants.map((participant: any) => (
                            <SelectItem key={participant.id} value={participant.study_id}>
                              {participant.study_id} - {participant.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label htmlFor="comp_timestamp">Measurement Time</Label>
                      <Input
                        id="comp_timestamp"
                        type="datetime-local"
                        value={comprehensiveFormData.measurement_timestamp}
                        onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, measurement_timestamp: e.target.value }))}
                      />
                    </div>

                    <div>
                      <Label htmlFor="comp_sample_id">Lab Sample ID</Label>
                      <div className="flex gap-2">
                        <Input
                          id="comp_sample_id"
                          value={comprehensiveFormData.lab_sample_id}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, lab_sample_id: e.target.value }))}
                          placeholder="e.g., COMP-LAB-1234567890-abc123"
                        />
                        <Button type="button" variant="outline" onClick={generateComprehensiveSampleId}>
                          <Scan className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Vital Signs Section */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Vital Signs</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="heart_rate">Heart Rate (bpm)</Label>
                        <Input
                          id="heart_rate"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.heart_rate}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, heart_rate: e.target.value }))}
                          placeholder="e.g., 72"
                        />
                      </div>
                      <div>
                        <Label htmlFor="respiration_rate">Respiration Rate (rpm)</Label>
                        <Input
                          id="respiration_rate"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.respiration_rate}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, respiration_rate: e.target.value }))}
                          placeholder="e.g., 16"
                        />
                      </div>
                      <div>
                        <Label htmlFor="spo2">SpO2 (%)</Label>
                        <Input
                          id="spo2"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.spo2}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, spo2: e.target.value }))}
                          placeholder="e.g., 98.5"
                        />
                      </div>
                      <div>
                        <Label htmlFor="bp_systolic">Blood Pressure Systolic (mmHg)</Label>
                        <Input
                          id="bp_systolic"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.blood_pressure_systolic}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, blood_pressure_systolic: e.target.value }))}
                          placeholder="e.g., 120"
                        />
                      </div>
                      <div>
                        <Label htmlFor="bp_diastolic">Blood Pressure Diastolic (mmHg)</Label>
                        <Input
                          id="bp_diastolic"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.blood_pressure_diastolic}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, blood_pressure_diastolic: e.target.value }))}
                          placeholder="e.g., 80"
                        />
                      </div>
                      <div>
                        <Label htmlFor="temperature">Temperature (°C)</Label>
                        <Input
                          id="temperature"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.temperature}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, temperature: e.target.value }))}
                          placeholder="e.g., 36.5"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Blood Biomarkers Section */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Blood Biomarkers</h3>
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                      <div>
                        <Label htmlFor="hemoglobin">Hemoglobin (g/dL)</Label>
                        <Input
                          id="hemoglobin"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.hemoglobin}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, hemoglobin: e.target.value }))}
                          placeholder="e.g., 14.5"
                        />
                      </div>
                      <div>
                        <Label htmlFor="hematocrit">Hematocrit (%)</Label>
                        <Input
                          id="hematocrit"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.hematocrit}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, hematocrit: e.target.value }))}
                          placeholder="e.g., 42.5"
                        />
                      </div>
                      <div>
                        <Label htmlFor="hba1c">HbA1c (%)</Label>
                        <Input
                          id="hba1c"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.hba1c}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, hba1c: e.target.value }))}
                          placeholder="e.g., 5.7"
                        />
                      </div>
                      <div>
                        <Label htmlFor="blood_glucose">Blood Glucose (mg/dL)</Label>
                        <Input
                          id="blood_glucose"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.blood_glucose}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, blood_glucose: e.target.value }))}
                          placeholder="e.g., 95"
                        />
                      </div>
                      <div>
                        <Label htmlFor="total_cholesterol">Total Cholesterol (mg/dL)</Label>
                        <Input
                          id="total_cholesterol"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.total_cholesterol}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, total_cholesterol: e.target.value }))}
                          placeholder="e.g., 180"
                        />
                      </div>
                      <div>
                        <Label htmlFor="hdl_cholesterol">HDL Cholesterol (mg/dL)</Label>
                        <Input
                          id="hdl_cholesterol"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.hdl_cholesterol}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, hdl_cholesterol: e.target.value }))}
                          placeholder="e.g., 50"
                        />
                      </div>
                      <div>
                        <Label htmlFor="ldl_cholesterol">LDL Cholesterol (mg/dL)</Label>
                        <Input
                          id="ldl_cholesterol"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.ldl_cholesterol}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, ldl_cholesterol: e.target.value }))}
                          placeholder="e.g., 100"
                        />
                      </div>
                      <div>
                        <Label htmlFor="triglycerides">Triglycerides (mg/dL)</Label>
                        <Input
                          id="triglycerides"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.triglycerides}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, triglycerides: e.target.value }))}
                          placeholder="e.g., 150"
                        />
                      </div>
                      <div>
                        <Label htmlFor="bilirubin">Bilirubin (mg/dL)</Label>
                        <Input
                          id="bilirubin"
                          type="number"
                          step="0.01"
                          value={comprehensiveFormData.bilirubin}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, bilirubin: e.target.value }))}
                          placeholder="e.g., 0.8"
                        />
                      </div>
                      <div>
                        <Label htmlFor="albumin">Albumin (g/dL)</Label>
                        <Input
                          id="albumin"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.albumin}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, albumin: e.target.value }))}
                          placeholder="e.g., 4.2"
                        />
                      </div>
                      <div>
                        <Label htmlFor="creatinine">Creatinine (mg/dL)</Label>
                        <Input
                          id="creatinine"
                          type="number"
                          step="0.01"
                          value={comprehensiveFormData.creatinine}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, creatinine: e.target.value }))}
                          placeholder="e.g., 1.0"
                        />
                      </div>
                      <div>
                        <Label htmlFor="bun">Blood Urea Nitrogen (mg/dL)</Label>
                        <Input
                          id="bun"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.blood_urea_nitrogen}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, blood_urea_nitrogen: e.target.value }))}
                          placeholder="e.g., 15"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Additional Biomarkers & Metadata */}
                  <div>
                    <h3 className="text-lg font-semibold mb-3">Additional Biomarkers & Metadata</h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div>
                        <Label htmlFor="melanin_index">Melanin Index</Label>
                        <Input
                          id="melanin_index"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.melanin_index}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, melanin_index: e.target.value }))}
                          placeholder="e.g., 45.2"
                        />
                      </div>
                      <div>
                        <Label htmlFor="stpi_score">STPI Score</Label>
                        <Input
                          id="stpi_score"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.stpi_score}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, stpi_score: e.target.value }))}
                          placeholder="e.g., 78.9"
                        />
                      </div>
                      <div>
                        <Label htmlFor="custom_index">Custom Biomarker Index</Label>
                        <Input
                          id="custom_index"
                          type="number"
                          step="0.1"
                          value={comprehensiveFormData.custom_biomarker_index}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, custom_biomarker_index: e.target.value }))}
                          placeholder="e.g., 92.1"
                        />
                      </div>
                      <div>
                        <Label htmlFor="measurement_method">Measurement Method</Label>
                        <Select
                          value={comprehensiveFormData.measurement_method}
                          onValueChange={(value) => setComprehensiveFormData(prev => ({ ...prev, measurement_method: value }))}
                        >
                          <SelectTrigger>
                            <SelectValue placeholder="Select method" />
                          </SelectTrigger>
                          <SelectContent>
                            {labMethods.map((method) => (
                              <SelectItem key={method} value={method}>
                                {method}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="device_id">Device ID</Label>
                        <Input
                          id="device_id"
                          value={comprehensiveFormData.device_id}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, device_id: e.target.value }))}
                          placeholder="e.g., FORECURA-001"
                        />
                      </div>
                      <div>
                        <Label htmlFor="confidence_score">Confidence Score (0-100)</Label>
                        <Input
                          id="confidence_score"
                          type="number"
                          min="0"
                          max="100"
                          value={comprehensiveFormData.confidence_score}
                          onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, confidence_score: e.target.value }))}
                          placeholder="85"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="comp_lab_facility">Lab Facility</Label>
                      <Input
                        id="comp_lab_facility"
                        value={comprehensiveFormData.lab_facility}
                        onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, lab_facility: e.target.value }))}
                        placeholder="e.g., LabCorp, Quest Diagnostics"
                      />
                    </div>
                    <div>
                      <Label htmlFor="comp_lab_technician">Lab Technician</Label>
                      <Input
                        id="comp_lab_technician"
                        value={comprehensiveFormData.lab_technician}
                        onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, lab_technician: e.target.value }))}
                        placeholder="Technician name or ID"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="notes">Notes</Label>
                    <Input
                      id="notes"
                      value={comprehensiveFormData.notes}
                      onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Additional notes or observations"
                    />
                  </div>

                  <div className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id="comp_qc_passed"
                      checked={comprehensiveFormData.quality_control_passed}
                      onChange={(e) => setComprehensiveFormData(prev => ({ ...prev, quality_control_passed: e.target.checked }))}
                      className="rounded"
                    />
                    <Label htmlFor="comp_qc_passed">Quality Control Passed</Label>
                  </div>

                  <div className="flex gap-2">
                    <Button type="submit" disabled={isLoading} className="flex-1">
                      {isLoading ? 'Processing...' : editingId ? 'Update Data' : 'Save Comprehensive Data'}
                    </Button>
                    {editingId && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => {
                          setEditingId(null);
                          setComprehensiveFormData({
                            study_id: '',
                            biomarker_type: 'ALL',
                            measurement_timestamp: '',
                            heart_rate: '',
                            respiration_rate: '',
                            blood_pressure_systolic: '',
                            blood_pressure_diastolic: '',
                            spo2: '',
                            temperature: '',
                            hemoglobin: '',
                            hematocrit: '',
                            hba1c: '',
                            blood_glucose: '',
                            total_cholesterol: '',
                            hdl_cholesterol: '',
                            ldl_cholesterol: '',
                            triglycerides: '',
                            bilirubin: '',
                            albumin: '',
                            creatinine: '',
                            blood_urea_nitrogen: '',
                            melanin_index: '',
                            stpi_score: '',
                            custom_biomarker_index: '',
                            measurement_method: '',
                            device_id: '',
                            lab_facility: '',
                            lab_technician: '',
                            quality_control_passed: true,
                            confidence_score: '85',
                            lab_sample_id: '',
                            lab_timestamp: '',
                            notes: ''
                          });
                        }}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Comprehensive Biomarkers Table */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-4 w-4" />
                  Comprehensive Biomarker Data
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Study ID</TableHead>
                        <TableHead>Timestamp</TableHead>
                        <TableHead>Heart Rate</TableHead>
                        <TableHead>BP (S/D)</TableHead>
                        <TableHead>SpO2</TableHead>
                        <TableHead>Hemoglobin</TableHead>
                        <TableHead>HbA1c</TableHead>
                        <TableHead>Glucose</TableHead>
                        <TableHead>Quality</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {comprehensiveBiomarkers.map((biomarker) => (
                        <TableRow key={biomarker.id}>
                          <TableCell className="font-medium">
                            {biomarker.study_id.split('-')[1]}
                          </TableCell>
                          <TableCell>
                            {new Date(biomarker.measurement_timestamp).toLocaleString()}
                          </TableCell>
                          <TableCell>{biomarker.heart_rate || '-'}</TableCell>
                          <TableCell>
                            {biomarker.blood_pressure_systolic && biomarker.blood_pressure_diastolic
                              ? `${biomarker.blood_pressure_systolic}/${biomarker.blood_pressure_diastolic}`
                              : '-'
                            }
                          </TableCell>
                          <TableCell>{biomarker.spo2 || '-'}</TableCell>
                          <TableCell>{biomarker.hemoglobin || '-'}</TableCell>
                          <TableCell>{biomarker.hba1c || '-'}</TableCell>
                          <TableCell>{biomarker.blood_glucose || '-'}</TableCell>
                          <TableCell>
                            <Badge variant={biomarker.quality_control_passed ? 'default' : 'destructive'}>
                              {biomarker.quality_control_passed ? 'Pass' : 'Fail'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleEdit(biomarker)}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  {comprehensiveBiomarkers.length === 0 && (
                    <div className="text-center text-muted-foreground py-8">
                      No comprehensive biomarker data yet
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};