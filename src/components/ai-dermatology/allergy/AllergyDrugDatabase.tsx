import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { 
  Pill, 
  AlertTriangle, 
  Clock, 
  Activity,
  CheckCircle,
  XCircle,
  Calendar
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface AllergyDrugDatabaseProps {
  onDataComplete?: (data: any) => void;
}

interface DrugAllergy {
  drugName: string;
  drugClass: string;
  reactionType: string;
  severity: string;
  symptoms: string[];
  onsetTime: string;
  dateDiagnosed: string;
  notes: string;
}

export const AllergyDrugDatabase: React.FC<AllergyDrugDatabaseProps> = ({
  onDataComplete
}) => {
  const [currentMedications, setCurrentMedications] = useState<string[]>([]);
  const [drugAllergies, setDrugAllergies] = useState<DrugAllergy[]>([]);
  const [newAllergy, setNewAllergy] = useState<Partial<DrugAllergy>>({});
  const [medicationInput, setMedicationInput] = useState('');
  const { toast } = useToast();

  const drugCategories = {
    antibiotics: {
      name: 'Antibiotics',
      drugs: [
        'Penicillin', 'Amoxicillin', 'Ampicillin', 'Cephalexin', 'Ceftriaxone',
        'Ciprofloxacin', 'Levofloxacin', 'Azithromycin', 'Clarithromycin',
        'Sulfamethoxazole', 'Trimethoprim-sulfamethoxazole', 'Vancomycin'
      ]
    },
    analgesics: {
      name: 'Pain Relievers & Anti-inflammatory',
      drugs: [
        'Aspirin', 'Ibuprofen', 'Naproxen', 'Diclofenac', 'Celecoxib',
        'Acetaminophen', 'Morphine', 'Codeine', 'Tramadol', 'Oxycodone'
      ]
    },
    anesthetics: {
      name: 'Anesthetics & Muscle Relaxants',
      drugs: [
        'Lidocaine', 'Procaine', 'Bupivacaine', 'Propofol', 'Sevoflurane',
        'Succinylcholine', 'Rocuronium', 'Vecuronium'
      ]
    },
    contrast: {
      name: 'Contrast Agents',
      drugs: [
        'Iodinated contrast media', 'Gadolinium-based agents', 'Barium sulfate'
      ]
    },
    chemotherapy: {
      name: 'Chemotherapy & Biologics',
      drugs: [
        'Cisplatin', 'Carboplatin', 'Paclitaxel', 'Docetaxel', 'Rituximab',
        'Infliximab', 'Trastuzumab', 'Bevacizumab'
      ]
    },
    others: {
      name: 'Others',
      drugs: [
        'Phenytoin', 'Carbamazepine', 'Lamotrigine', 'Allopurinol',
        'Insulin', 'Vaccine components'
      ]
    }
  };

  const reactionTypes = [
    'Immediate (Type I)', 'Cytotoxic (Type II)', 'Immune Complex (Type III)', 
    'Delayed (Type IV)', 'Unknown mechanism'
  ];

  const severityLevels = [
    'Mild (skin rash only)', 
    'Moderate (systemic symptoms)', 
    'Severe (organ involvement)', 
    'Life-threatening (anaphylaxis)'
  ];

  const reactionSymptoms = [
    'Skin rash', 'Urticaria (hives)', 'Itching', 'Swelling', 'Angioedema',
    'Difficulty breathing', 'Wheezing', 'Chest tightness', 'Nausea', 'Vomiting',
    'Diarrhea', 'Dizziness', 'Hypotension', 'Rapid heart rate', 'Loss of consciousness'
  ];

  const onsetTimeOptions = [
    'Immediate (< 1 hour)', 
    'Accelerated (1-72 hours)', 
    'Delayed (> 72 hours)', 
    'Unknown'
  ];

  const addCurrentMedication = () => {
    if (medicationInput.trim() && !currentMedications.includes(medicationInput.trim())) {
      setCurrentMedications(prev => [...prev, medicationInput.trim()]);
      setMedicationInput('');
    }
  };

  const removeCurrentMedication = (medication: string) => {
    setCurrentMedications(prev => prev.filter(med => med !== medication));
  };

  const addDrugAllergy = () => {
    if (!newAllergy.drugName || !newAllergy.reactionType || !newAllergy.severity) {
      toast({
        title: "Incomplete Information",
        description: "Please fill in drug name, reaction type, and severity.",
        variant: "destructive"
      });
      return;
    }

    const allergy: DrugAllergy = {
      drugName: newAllergy.drugName || '',
      drugClass: newAllergy.drugClass || '',
      reactionType: newAllergy.reactionType || '',
      severity: newAllergy.severity || '',
      symptoms: newAllergy.symptoms || [],
      onsetTime: newAllergy.onsetTime || '',
      dateDiagnosed: newAllergy.dateDiagnosed || '',
      notes: newAllergy.notes || ''
    };

    setDrugAllergies(prev => [...prev, allergy]);
    setNewAllergy({});
    
    toast({
      title: "Drug Allergy Added",
      description: `${allergy.drugName} allergy has been recorded.`,
    });
  };

  const removeDrugAllergy = (index: number) => {
    setDrugAllergies(prev => prev.filter((_, i) => i !== index));
  };

  const handleSymptomToggle = (symptom: string) => {
    setNewAllergy(prev => ({
      ...prev,
      symptoms: prev.symptoms?.includes(symptom)
        ? prev.symptoms.filter(s => s !== symptom)
        : [...(prev.symptoms || []), symptom]
    }));
  };

  const getSeverityColor = (severity: string) => {
    if (severity.includes('Mild')) return 'text-green-600 bg-green-50 border-green-200';
    if (severity.includes('Moderate')) return 'text-yellow-600 bg-yellow-50 border-yellow-200';
    if (severity.includes('Severe')) return 'text-red-600 bg-red-50 border-red-200';
    if (severity.includes('Life-threatening')) return 'text-red-800 bg-red-100 border-red-300';
    return 'text-gray-600 bg-gray-50 border-gray-200';
  };

  const checkDrugInteractions = () => {
    const interactions = [];
    
    // Check for cross-allergies
    drugAllergies.forEach(allergy => {
      currentMedications.forEach(medication => {
        if (checkCrossAllergy(allergy.drugName, medication)) {
          interactions.push({
            type: 'cross-allergy',
            allergy: allergy.drugName,
            medication: medication,
            warning: 'Potential cross-allergic reaction'
          });
        }
      });
    });

    return interactions;
  };

  const checkCrossAllergy = (allergyDrug: string, currentMed: string) => {
    // Simplified cross-allergy checking
    const crossAllergyGroups = [
      ['penicillin', 'amoxicillin', 'ampicillin'],
      ['cephalexin', 'ceftriaxone', 'cefuroxime'],
      ['aspirin', 'ibuprofen', 'naproxen', 'diclofenac']
    ];

    return crossAllergyGroups.some(group => 
      group.some(drug => allergyDrug.toLowerCase().includes(drug)) &&
      group.some(drug => currentMed.toLowerCase().includes(drug))
    );
  };

  const handleSaveData = () => {
    const drugData = {
      currentMedications,
      drugAllergies,
      interactions: checkDrugInteractions(),
      riskAssessment: generateRiskAssessment(),
      completedAt: new Date().toISOString()
    };

    onDataComplete?.(drugData);
    
    toast({
      title: "Drug Data Saved",
      description: "Drug allergy and medication data has been recorded.",
    });
  };

  const generateRiskAssessment = () => {
    const hasLifeThreatening = drugAllergies.some(allergy => 
      allergy.severity.includes('Life-threatening')
    );
    const hasSevereAllergies = drugAllergies.some(allergy => 
      allergy.severity.includes('Severe')
    );
    const interactions = checkDrugInteractions();

    let riskLevel = 'low';
    if (hasLifeThreatening || interactions.length > 0) riskLevel = 'high';
    else if (hasSevereAllergies) riskLevel = 'moderate';

    return {
      riskLevel,
      allergyCount: drugAllergies.length,
      hasLifeThreatening,
      hasSevereAllergies,
      interactionCount: interactions.length,
      recommendations: generateRecommendations(riskLevel, interactions)
    };
  };

  const generateRecommendations = (riskLevel: string, interactions: any[]) => {
    const recommendations = [];
    
    if (riskLevel === 'high') {
      recommendations.push('Immediate medical alert bracelet recommended');
      recommendations.push('Inform all healthcare providers of drug allergies');
    }
    
    if (interactions.length > 0) {
      recommendations.push('Review current medications for potential cross-allergies');
      recommendations.push('Consider alternative medications');
    }
    
    if (drugAllergies.length > 0) {
      recommendations.push('Carry emergency medication if prescribed');
      recommendations.push('Regular allergy review with healthcare provider');
    }

    return recommendations;
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Pill className="h-5 w-5" />
            Drug Allergy Database & Screening
            <Badge variant="outline" className="text-purple-700">
              Safety Critical
            </Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="current-meds" className="w-full">
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="current-meds">Current Medications</TabsTrigger>
              <TabsTrigger value="drug-allergies">Drug Allergies</TabsTrigger>
              <TabsTrigger value="assessment">Risk Assessment</TabsTrigger>
            </TabsList>

            <TabsContent value="current-meds" className="space-y-4">
              <div>
                <Label htmlFor="medication-input">Add Current Medications</Label>
                <div className="flex gap-2">
                  <Input
                    id="medication-input"
                    value={medicationInput}
                    onChange={(e) => setMedicationInput(e.target.value)}
                    placeholder="Enter medication name..."
                    onKeyPress={(e) => e.key === 'Enter' && addCurrentMedication()}
                  />
                  <Button onClick={addCurrentMedication}>Add</Button>
                </div>
              </div>

              {currentMedications.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Current Medications</h4>
                  <div className="space-y-2">
                    {currentMedications.map((medication, index) => (
                      <div key={index} className="flex justify-between items-center p-2 bg-blue-50 rounded">
                        <span>{medication}</span>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => removeCurrentMedication(medication)}
                        >
                          <XCircle className="h-4 w-4" />
                        </Button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="font-semibold mb-2">Quick Add Common Drugs</h4>
                <div className="space-y-3">
                  {Object.entries(drugCategories).map(([key, category]) => (
                    <div key={key}>
                      <Label className="text-sm font-medium">{category.name}</Label>
                      <div className="grid grid-cols-2 md:grid-cols-3 gap-1 mt-1">
                        {category.drugs.map(drug => (
                          <Button
                            key={drug}
                            size="sm"
                            variant="outline"
                            className="justify-start text-xs h-8"
                            onClick={() => {
                              if (!currentMedications.includes(drug)) {
                                setCurrentMedications(prev => [...prev, drug]);
                              }
                            }}
                            disabled={currentMedications.includes(drug)}
                          >
                            {currentMedications.includes(drug) && <CheckCircle className="h-3 w-3 mr-1" />}
                            {drug}
                          </Button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </TabsContent>

            <TabsContent value="drug-allergies" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Add Drug Allergy</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="drug-name">Drug Name *</Label>
                      <Input
                        id="drug-name"
                        value={newAllergy.drugName || ''}
                        onChange={(e) => setNewAllergy(prev => ({ ...prev, drugName: e.target.value }))}
                        placeholder="Enter drug name"
                      />
                    </div>

                    <div>
                      <Label htmlFor="drug-class">Drug Class</Label>
                      <Input
                        id="drug-class"
                        value={newAllergy.drugClass || ''}
                        onChange={(e) => setNewAllergy(prev => ({ ...prev, drugClass: e.target.value }))}
                        placeholder="e.g., Penicillin, NSAID"
                      />
                    </div>
                  </div>

                  <div>
                    <Label>Reaction Type *</Label>
                    <RadioGroup
                      value={newAllergy.reactionType || ''}
                      onValueChange={(value) => setNewAllergy(prev => ({ ...prev, reactionType: value }))}
                    >
                      {reactionTypes.map(type => (
                        <div key={type} className="flex items-center space-x-2">
                          <RadioGroupItem value={type} id={`reaction-${type}`} />
                          <Label htmlFor={`reaction-${type}`} className="text-sm">{type}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>

                  <div>
                    <Label>Severity *</Label>
                    <RadioGroup
                      value={newAllergy.severity || ''}
                      onValueChange={(value) => setNewAllergy(prev => ({ ...prev, severity: value }))}
                    >
                      {severityLevels.map(level => (
                        <div key={level} className="flex items-center space-x-2">
                          <RadioGroupItem value={level} id={`severity-${level}`} />
                          <Label htmlFor={`severity-${level}`} className="text-sm">{level}</Label>
                        </div>
                      ))}
                    </RadioGroup>
                  </div>

                  <div>
                    <Label>Symptoms</Label>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                      {reactionSymptoms.map(symptom => (
                        <div key={symptom} className="flex items-center space-x-2">
                          <Checkbox
                            id={`symptom-${symptom}`}
                            checked={newAllergy.symptoms?.includes(symptom) || false}
                            onCheckedChange={() => handleSymptomToggle(symptom)}
                          />
                          <Label htmlFor={`symptom-${symptom}`} className="text-sm">{symptom}</Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label>Onset Time</Label>
                      <RadioGroup
                        value={newAllergy.onsetTime || ''}
                        onValueChange={(value) => setNewAllergy(prev => ({ ...prev, onsetTime: value }))}
                      >
                        {onsetTimeOptions.map(time => (
                          <div key={time} className="flex items-center space-x-2">
                            <RadioGroupItem value={time} id={`onset-${time}`} />
                            <Label htmlFor={`onset-${time}`} className="text-sm">{time}</Label>
                          </div>
                        ))}
                      </RadioGroup>
                    </div>

                    <div>
                      <Label htmlFor="date-diagnosed">Date Diagnosed</Label>
                      <Input
                        id="date-diagnosed"
                        type="date"
                        value={newAllergy.dateDiagnosed || ''}
                        onChange={(e) => setNewAllergy(prev => ({ ...prev, dateDiagnosed: e.target.value }))}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="allergy-notes">Additional Notes</Label>
                    <Textarea
                      id="allergy-notes"
                      value={newAllergy.notes || ''}
                      onChange={(e) => setNewAllergy(prev => ({ ...prev, notes: e.target.value }))}
                      placeholder="Additional details about the reaction..."
                    />
                  </div>

                  <Button onClick={addDrugAllergy} className="w-full">
                    Add Drug Allergy
                  </Button>
                </CardContent>
              </Card>

              {drugAllergies.length > 0 && (
                <div>
                  <h4 className="font-semibold mb-2">Recorded Drug Allergies</h4>
                  <div className="space-y-2">
                    {drugAllergies.map((allergy, index) => (
                      <Card key={index}>
                        <CardContent className="p-4">
                          <div className="flex justify-between items-start">
                            <div className="space-y-2">
                              <div className="flex items-center gap-2">
                                <span className="font-semibold">{allergy.drugName}</span>
                                {allergy.drugClass && (
                                  <Badge variant="outline">{allergy.drugClass}</Badge>
                                )}
                                <Badge className={getSeverityColor(allergy.severity)}>
                                  {allergy.severity.split(' ')[0]}
                                </Badge>
                              </div>
                              <p className="text-sm text-gray-600">
                                Reaction: {allergy.reactionType}
                              </p>
                              {allergy.symptoms.length > 0 && (
                                <p className="text-sm text-gray-600">
                                  Symptoms: {allergy.symptoms.join(', ')}
                                </p>
                              )}
                              {allergy.onsetTime && (
                                <p className="text-sm text-gray-600">
                                  Onset: {allergy.onsetTime}
                                </p>
                              )}
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => removeDrugAllergy(index)}
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                </div>
              )}
            </TabsContent>

            <TabsContent value="assessment" className="space-y-4">
              {drugAllergies.length > 0 || currentMedications.length > 0 ? (
                <div className="space-y-4">
                  {checkDrugInteractions().length > 0 && (
                    <Alert className="border-red-200 bg-red-50">
                      <AlertTriangle className="h-4 w-4 text-red-600" />
                      <AlertDescription className="text-red-800">
                        <strong>Potential Drug Interactions Detected!</strong>
                        <div className="mt-2 space-y-1">
                          {checkDrugInteractions().map((interaction, index) => (
                            <div key={index} className="text-sm">
                              • {interaction.allergy} ↔ {interaction.medication}: {interaction.warning}
                            </div>
                          ))}
                        </div>
                      </AlertDescription>
                    </Alert>
                  )}

                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Activity className="h-5 w-5" />
                        Risk Assessment Summary
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <h4 className="font-semibold mb-2">Statistics</h4>
                          <div className="space-y-1 text-sm">
                            <div>Current medications: {currentMedications.length}</div>
                            <div>Known drug allergies: {drugAllergies.length}</div>
                            <div>Potential interactions: {checkDrugInteractions().length}</div>
                          </div>
                        </div>

                        <div>
                          <h4 className="font-semibold mb-2">Risk Level</h4>
                          <Badge className={getSeverityColor(generateRiskAssessment().riskLevel)}>
                            {generateRiskAssessment().riskLevel.toUpperCase()} RISK
                          </Badge>
                        </div>
                      </div>

                      {generateRiskAssessment().recommendations.length > 0 && (
                        <div className="mt-4">
                          <h4 className="font-semibold mb-2">Recommendations</h4>
                          <div className="space-y-1">
                            {generateRiskAssessment().recommendations.map((rec, index) => (
                              <div key={index} className="flex items-center gap-2 text-sm">
                                <CheckCircle className="h-3 w-3 text-green-600 flex-shrink-0" />
                                <span>{rec}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </div>
              ) : (
                <div className="text-center py-8">
                  <Pill className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No Drug Data</h3>
                  <p className="text-gray-600">
                    Add current medications and drug allergies to generate a risk assessment.
                  </p>
                </div>
              )}
            </TabsContent>
          </Tabs>

          <Button 
            onClick={handleSaveData} 
            className="w-full mt-4"
            disabled={currentMedications.length === 0 && drugAllergies.length === 0}
          >
            Save Drug Data
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};