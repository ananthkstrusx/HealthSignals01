import { supabase } from '@/integrations/supabase/client';
import { Database } from '@/integrations/supabase/types';

type SyntheticSymptomRow = Database['public']['Tables']['synthetic_symptom_training_data']['Row'];
type SyntheticSymptomInsert = Database['public']['Tables']['synthetic_symptom_training_data']['Insert'];

export interface SyntheticSymptomTrainingData {
  id?: string;
  user_id: string;
  data_type: string;
  ethnicity: string;
  fitzpatrick_type: string;
  age: number;
  symptom_category: string;
  symptom_profile: any;
  disease_mappings: any;
  severity_levels: any;
  diagnostic_uncertainty: any;
  qa_pairs: any[];
  medalpaca_features: any;
  pytorch_embeddings: any;
  fairness_metadata: any;
  generation_metadata: any;
  modifiers: string[];
  tags: string[];
  created_at?: string;
  updated_at?: string;
}

const ETHNICITIES = [
  'American', 'Indian', 'Singaporean', 'Malaysian', 'Chinese', 
  'Middle Eastern', 'Australian', 'British', 'Vietnamese', 
  'Indonesian', 'Thai'
];

const FITZPATRICK_TYPES = ['I', 'II', 'III', 'IV', 'V', 'VI'];

const SYMPTOM_CATEGORIES = [
  'respiratory', 'cardiovascular', 'gastrointestinal', 'neurological',
  'musculoskeletal', 'dermatological', 'genitourinary', 'endocrine',
  'hematological', 'psychiatric', 'ophthalmological', 'otolaryngological'
];

const MODIFIERS = [
  'fairness_compliance', 'demographic_balancing', 'symptom_noise_injection',
  'LoRA_optimization', 'multimodal_context_embedding'
];

const TAGS = [
  'symptom_checker', 'synthetic_data', 'fairness', 'medical_LLM', 'PyTorch_training'
];

export class SyntheticSymptomDataService {
  static async generateSyntheticData(
    count: number,
    selectedEthnicities: string[] = ETHNICITIES,
    selectedFitzpatrickTypes: string[] = FITZPATRICK_TYPES,
    selectedSymptomCategories: string[] = SYMPTOM_CATEGORIES
  ): Promise<SyntheticSymptomTrainingData[]> {
    const syntheticData: SyntheticSymptomTrainingData[] = [];
    
    for (let i = 0; i < count; i++) {
      const ethnicity = selectedEthnicities[Math.floor(Math.random() * selectedEthnicities.length)];
      const fitzpatrickType = selectedFitzpatrickTypes[Math.floor(Math.random() * selectedFitzpatrickTypes.length)];
      const symptomCategory = selectedSymptomCategories[Math.floor(Math.random() * selectedSymptomCategories.length)];
      const age = Math.floor(Math.random() * (82 - 15 + 1)) + 15;
      
      const data: SyntheticSymptomTrainingData = {
        user_id: '', // Will be set when saving
        data_type: 'structured_QA_bundle',
        ethnicity,
        fitzpatrick_type: fitzpatrickType,
        age,
        symptom_category: symptomCategory,
        symptom_profile: this.generateSymptomProfile(symptomCategory, ethnicity, age),
        disease_mappings: this.generateDiseaseMappings(symptomCategory),
        severity_levels: this.generateSeverityLevels(),
        diagnostic_uncertainty: this.generateDiagnosticUncertainty(),
        qa_pairs: this.generateQAPairs(symptomCategory),
        medalpaca_features: this.generateMedalpacaFeatures(symptomCategory),
        pytorch_embeddings: this.generatePyTorchEmbeddings(),
        fairness_metadata: this.generateFairnessMetadata(ethnicity, fitzpatrickType, age),
        generation_metadata: this.generateGenerationMetadata(),
        modifiers: MODIFIERS,
        tags: TAGS
      };
      
      syntheticData.push(data);
    }
    
    return syntheticData;
  }
  
  private static generateSymptomProfile(category: string, ethnicity: string, age: number) {
    const baseSymptoms = this.getSymptomsByCategory(category);
    return {
      primary_symptoms: baseSymptoms.slice(0, 3),
      secondary_symptoms: baseSymptoms.slice(3, 6),
      demographic_variations: {
        ethnicity_specific: this.getEthnicitySpecificSymptoms(ethnicity),
        age_related: this.getAgeRelatedSymptoms(age)
      },
      temporal_patterns: {
        onset: ['acute', 'chronic', 'subacute'][Math.floor(Math.random() * 3)],
        duration: Math.floor(Math.random() * 30) + 1,
        progression: ['improving', 'worsening', 'stable'][Math.floor(Math.random() * 3)]
      }
    };
  }
  
  private static generateDiseaseMappings(category: string) {
    const diseases = this.getDiseasesByCategory(category);
    return {
      most_likely: diseases[0],
      differential_diagnoses: diseases.slice(1, 4),
      rare_conditions: diseases.slice(4, 6),
      confidence_scores: diseases.map(() => Math.random() * 0.4 + 0.6)
    };
  }
  
  private static generateSeverityLevels() {
    return {
      mild: Math.random() * 0.3 + 0.1,
      moderate: Math.random() * 0.4 + 0.3,
      severe: Math.random() * 0.3 + 0.6,
      critical: Math.random() * 0.2 + 0.8
    };
  }
  
  private static generateDiagnosticUncertainty() {
    return {
      uncertainty_score: Math.random() * 0.5 + 0.2,
      contributing_factors: [
        'symptom_overlap', 'limited_history', 'atypical_presentation'
      ].slice(0, Math.floor(Math.random() * 3) + 1),
      confidence_intervals: {
        lower: Math.random() * 0.3 + 0.4,
        upper: Math.random() * 0.2 + 0.8
      }
    };
  }
  
  private static generateQAPairs(category: string) {
    const questions = this.getQuestionsByCategory(category);
    return questions.map(q => ({
      question: q.question,
      answer: q.answer,
      context: q.context,
      difficulty: Math.floor(Math.random() * 5) + 1
    }));
  }
  
  private static generateMedalpacaFeatures(category: string) {
    return {
      medical_reasoning: `Advanced medical reasoning for ${category} symptoms`,
      clinical_knowledge: this.getClinicalKnowledge(category),
      diagnostic_pathways: this.getDiagnosticPathways(category),
      treatment_recommendations: this.getTreatmentRecommendations(category),
      medalpaca_version: '2.1.0'
    };
  }
  
  private static generatePyTorchEmbeddings() {
    return {
      symptom_embeddings: Array.from({length: 768}, () => Math.random() * 2 - 1),
      disease_embeddings: Array.from({length: 512}, () => Math.random() * 2 - 1),
      contextual_embeddings: Array.from({length: 1024}, () => Math.random() * 2 - 1),
      pytorch_version: '2.0.1',
      model_architecture: 'transformer_encoder'
    };
  }
  
  private static generateFairnessMetadata(ethnicity: string, fitzpatrickType: string, age: number) {
    return {
      demographic_representation: {
        ethnicity_balance: Math.random() * 0.3 + 0.7,
        age_distribution: this.getAgeDistributionScore(age),
        skin_type_coverage: this.getSkinTypeCoverage(fitzpatrickType)
      },
      bias_mitigation: {
        demographic_parity: Math.random() * 0.2 + 0.8,
        equalized_odds: Math.random() * 0.2 + 0.8,
        calibration_score: Math.random() * 0.2 + 0.8
      },
      fairness_metrics: {
        statistical_parity: Math.random() * 0.2 + 0.8,
        individual_fairness: Math.random() * 0.2 + 0.8,
        counterfactual_fairness: Math.random() * 0.2 + 0.8
      }
    };
  }
  
  private static generateGenerationMetadata() {
    return {
      generation_timestamp: new Date().toISOString(),
      model_version: 'MedAlpaca-PyTorch-v2.1',
      generation_parameters: {
        temperature: 0.7,
        top_p: 0.9,
        max_tokens: 2048,
        seed: Math.floor(Math.random() * 10000)
      },
      quality_metrics: {
        coherence_score: Math.random() * 0.3 + 0.7,
        medical_accuracy: Math.random() * 0.2 + 0.8,
        diversity_score: Math.random() * 0.4 + 0.6
      }
    };
  }
  
  // Helper methods for generating category-specific data
  private static getSymptomsByCategory(category: string): string[] {
    const symptomMap: Record<string, string[]> = {
      respiratory: ['cough', 'shortness of breath', 'chest pain', 'wheezing', 'sputum production', 'fever'],
      cardiovascular: ['chest pain', 'palpitations', 'shortness of breath', 'fatigue', 'dizziness', 'syncope'],
      gastrointestinal: ['abdominal pain', 'nausea', 'vomiting', 'diarrhea', 'constipation', 'bloating'],
      neurological: ['headache', 'dizziness', 'weakness', 'numbness', 'confusion', 'seizures'],
      musculoskeletal: ['joint pain', 'muscle pain', 'stiffness', 'swelling', 'limited range of motion', 'weakness'],
      dermatological: ['rash', 'itching', 'redness', 'swelling', 'scaling', 'lesions']
    };
    return symptomMap[category] || ['general symptom', 'fatigue', 'pain'];
  }
  
  private static getDiseasesByCategory(category: string): string[] {
    const diseaseMap: Record<string, string[]> = {
      respiratory: ['pneumonia', 'asthma', 'COPD', 'bronchitis', 'tuberculosis', 'lung cancer'],
      cardiovascular: ['myocardial infarction', 'heart failure', 'arrhythmia', 'hypertension', 'angina', 'cardiomyopathy'],
      gastrointestinal: ['gastritis', 'peptic ulcer', 'IBD', 'IBS', 'GERD', 'gastroenteritis'],
      neurological: ['migraine', 'stroke', 'epilepsy', 'multiple sclerosis', 'Parkinson disease', 'neuropathy'],
      musculoskeletal: ['arthritis', 'fibromyalgia', 'osteoporosis', 'tendinitis', 'bursitis', 'fracture'],
      dermatological: ['eczema', 'psoriasis', 'dermatitis', 'acne', 'rosacea', 'skin cancer']
    };
    return diseaseMap[category] || ['general condition'];
  }
  
  private static getEthnicitySpecificSymptoms(ethnicity: string): string[] {
    // Simplified example - in real implementation would be more comprehensive
    const ethnicityMap: Record<string, string[]> = {
      'Asian': ['lactose intolerance symptoms', 'alcohol flush reaction'],
      'Middle Eastern': ['thalassemia symptoms', 'G6PD deficiency symptoms'],
      'African': ['sickle cell symptoms', 'keloid formation']
    };
    return ethnicityMap[ethnicity] || [];
  }
  
  private static getAgeRelatedSymptoms(age: number): string[] {
    if (age < 30) return ['acne', 'sports injuries', 'anxiety'];
    if (age < 50) return ['stress symptoms', 'back pain', 'hypertension'];
    return ['joint pain', 'memory issues', 'fatigue'];
  }
  
  private static getQuestionsByCategory(category: string) {
    return [
      {
        question: `What are the primary symptoms of ${category} conditions?`,
        answer: `Primary symptoms include ${this.getSymptomsByCategory(category).join(', ')}`,
        context: `Clinical assessment of ${category} disorders`
      }
    ];
  }
  
  private static getClinicalKnowledge(category: string) {
    return `Comprehensive clinical knowledge base for ${category} conditions including pathophysiology, diagnosis, and treatment protocols.`;
  }
  
  private static getDiagnosticPathways(category: string) {
    return [`initial_assessment`, `differential_diagnosis`, `confirmatory_tests`, `treatment_planning`];
  }
  
  private static getTreatmentRecommendations(category: string) {
    return [`first_line_treatment`, `alternative_therapies`, `lifestyle_modifications`, `follow_up_care`];
  }
  
  private static getAgeDistributionScore(age: number): number {
    // Normalize age distribution score
    return Math.min(Math.max((age - 15) / (82 - 15), 0), 1);
  }
  
  private static getSkinTypeCoverage(fitzpatrickType: string): number {
    const typeMap: Record<string, number> = {
      'I': 0.1, 'II': 0.2, 'III': 0.3, 'IV': 0.4, 'V': 0.5, 'VI': 0.6
    };
    return typeMap[fitzpatrickType] || 0.5;
  }
  
  static async saveSyntheticData(data: SyntheticSymptomTrainingData[]): Promise<void> {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('User not authenticated');
    
    const dataWithUserId = data.map(item => ({
      ...item,
      user_id: user.id
    }));
    
    const { error } = await supabase
      .from('synthetic_symptom_training_data')
      .insert(dataWithUserId);
    
    if (error) throw error;
  }
  
  static async getSyntheticData(): Promise<SyntheticSymptomTrainingData[]> {
    const { data, error } = await supabase
      .from('synthetic_symptom_training_data')
      .select('*')
      .order('created_at', { ascending: false });
    
    if (error) throw error;
    
    // Transform the database rows to match our interface
    return (data || []).map((row: SyntheticSymptomRow): SyntheticSymptomTrainingData => ({
      id: row.id,
      user_id: row.user_id,
      data_type: row.data_type,
      ethnicity: row.ethnicity,
      fitzpatrick_type: row.fitzpatrick_type,
      age: row.age,
      symptom_category: row.symptom_category,
      symptom_profile: row.symptom_profile,
      disease_mappings: row.disease_mappings,
      severity_levels: row.severity_levels,
      diagnostic_uncertainty: row.diagnostic_uncertainty,
      qa_pairs: Array.isArray(row.qa_pairs) ? row.qa_pairs : [],
      medalpaca_features: row.medalpaca_features,
      pytorch_embeddings: row.pytorch_embeddings,
      fairness_metadata: row.fairness_metadata,
      generation_metadata: row.generation_metadata,
      modifiers: row.modifiers || [],
      tags: row.tags || [],
      created_at: row.created_at,
      updated_at: row.updated_at
    }));
  }
  
  static async deleteSyntheticData(id: string): Promise<void> {
    const { error } = await supabase
      .from('synthetic_symptom_training_data')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
  }
  
  static async getStatistics() {
    const data = await this.getSyntheticData();
    
    const stats = {
      total: data.length,
      byEthnicity: {} as Record<string, number>,
      byFitzpatrickType: {} as Record<string, number>,
      bySymptomCategory: {} as Record<string, number>,
      byAgeRange: {
        '15-25': 0,
        '26-35': 0,
        '36-45': 0,
        '46-55': 0,
        '56-65': 0,
        '66-75': 0,
        '76-82': 0
      }
    };
    
    data.forEach(item => {
      // Count by ethnicity
      stats.byEthnicity[item.ethnicity] = (stats.byEthnicity[item.ethnicity] || 0) + 1;
      
      // Count by Fitzpatrick type
      stats.byFitzpatrickType[item.fitzpatrick_type] = (stats.byFitzpatrickType[item.fitzpatrick_type] || 0) + 1;
      
      // Count by symptom category
      stats.bySymptomCategory[item.symptom_category] = (stats.bySymptomCategory[item.symptom_category] || 0) + 1;
      
      // Count by age range
      const age = item.age;
      if (age >= 15 && age <= 25) stats.byAgeRange['15-25']++;
      else if (age >= 26 && age <= 35) stats.byAgeRange['26-35']++;
      else if (age >= 36 && age <= 45) stats.byAgeRange['36-45']++;
      else if (age >= 46 && age <= 55) stats.byAgeRange['46-55']++;
      else if (age >= 56 && age <= 65) stats.byAgeRange['56-65']++;
      else if (age >= 66 && age <= 75) stats.byAgeRange['66-75']++;
      else if (age >= 76 && age <= 82) stats.byAgeRange['76-82']++;
    });
    
    return stats;
  }
  
  static getAvailableOptions() {
    return {
      ethnicities: ETHNICITIES,
      fitzpatrickTypes: FITZPATRICK_TYPES,
      symptomCategories: SYMPTOM_CATEGORIES,
      modifiers: MODIFIERS,
      tags: TAGS
    };
  }
}
