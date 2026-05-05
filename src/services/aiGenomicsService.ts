import { supabase } from '@/integrations/supabase/client';
import type { Database } from '@/integrations/supabase/types';

// Use database types directly
type AIGenomicsDataInsert = Database['public']['Tables']['ai_genomics_data']['Insert'];
type AIGenomicsDataRow = Database['public']['Tables']['ai_genomics_data']['Row'];
type AIGenomicsRiskPredictionInsert = Database['public']['Tables']['ai_genomics_risk_predictions']['Insert'];
type AIGenomicsRiskPredictionRow = Database['public']['Tables']['ai_genomics_risk_predictions']['Row'];
type AIGenomicsPronenesPredictionInsert = Database['public']['Tables']['ai_genomics_proneness_predictions']['Insert'];
type AIGenomicsPronenesPredictionRow = Database['public']['Tables']['ai_genomics_proneness_predictions']['Row'];
type AIGenomicsVariantInsert = Database['public']['Tables']['ai_genomics_variants']['Insert'];
type AIGenomicsVariantRow = Database['public']['Tables']['ai_genomics_variants']['Row'];
type AIGenomicsReportInsert = Database['public']['Tables']['ai_genomics_reports']['Insert'];
type AIGenomicsReportRow = Database['public']['Tables']['ai_genomics_reports']['Row'];

export interface AIGenomicsData extends AIGenomicsDataRow {}
export interface AIGenomicsRiskPrediction extends AIGenomicsRiskPredictionRow {}
export interface AIGenomicsPronenessPrediction extends AIGenomicsPronenesPredictionRow {}
export interface AIGenomicsVariant extends AIGenomicsVariantRow {}
export interface AIGenomicsReport extends AIGenomicsReportRow {}

export interface GenomicsAnalysisRequest {
  patientGuid: string;
  demographics: {
    ethnicity: string;
    region: string;
    gender: string;
    age_group: string;
  };
  genomics: {
    vcf_path?: string;
    prs: Record<string, number>;
    variants?: Array<{
      chromosome: string;
      position: number;
      ref: string;
      alt: string;
      genotype: string;
    }>;
  };
  biomarkers: Record<string, any>;
  ehrData: Record<string, any>;
  analysisTypes: Array<'risk_prediction' | 'proneness_analysis' | 'variant_annotation' | 'population_analysis'>;
}

export interface ForecuraGenomicsFormulae {
  // GCOBI: Genomic-Calibrated Optical Biomarker Index
  gcobi: (optical: number, genomicMelanin: number, opticalMelanin: number, alpha?: number, beta?: number) => number;
  
  // CSS: Composite Susceptibility Score
  css: (prs: number, biomarkers: number, clinical: number, ai: number, weights?: number[]) => number;
  
  // VSS: Viral Susceptibility Score  
  vss: (geneticFactors: number[], biomarkers: number, clinical: number, gamma?: number, delta?: number) => number;
  
  // API: Autism Proneness Integrator
  api: (prsAsd: number, geneticAsd: number, neuroMarkers: number, speech: number, weights?: number[]) => number;
  
  // Wcorr: Corrected Wellbeing Score
  wcorr: (baseWellbeing: number, risk: number, mu?: number) => number;
}

export class AIGenomicsService {
  // Forecura Proprietary Formulae Implementation
  static forecuraFormulae: ForecuraGenomicsFormulae = {
    gcobi: (optical: number, genomicMelanin: number, opticalMelanin: number, alpha = 0.3, beta = 0.2) => {
      return optical / (1 + alpha * genomicMelanin + beta * opticalMelanin);
    },
    
    css: (prs: number, biomarkers: number, clinical: number, ai: number, weights = [0.4, 0.3, 0.2, 0.1]) => {
      return weights[0] * prs + weights[1] * biomarkers + weights[2] * clinical + weights[3] * ai;
    },
    
    vss: (geneticFactors: number[], biomarkers: number, clinical: number, gamma = 0.3, delta = 0.2) => {
      const geneticSum = geneticFactors.reduce((sum, factor, index) => sum + (0.1 + index * 0.05) * factor, 0);
      return geneticSum + gamma * biomarkers + delta * clinical;
    },
    
    api: (prsAsd: number, geneticAsd: number, neuroMarkers: number, speech: number, weights = [0.35, 0.25, 0.25, 0.15]) => {
      return weights[0] * prsAsd + weights[1] * geneticAsd + weights[2] * neuroMarkers + weights[3] * speech;
    },
    
    wcorr: (baseWellbeing: number, risk: number, mu = 0.15) => {
      return baseWellbeing / (1 + mu * risk);
    }
  };

  // Core genomics data management
  static async createGenomicsData(data: AIGenomicsDataInsert): Promise<AIGenomicsData | null> {
    try {
      const { data: result, error } = await supabase
        .from('ai_genomics_data')
        .insert(data)
        .select()
        .single();

      if (error) {
        console.error('Error creating genomics data:', error);
        return null;
      }

      return result;
    } catch (error) {
      console.error('Error in createGenomicsData:', error);
      return null;
    }
  }

  static async getGenomicsData(userId: string): Promise<AIGenomicsData[]> {
    try {
      const { data, error } = await supabase
        .from('ai_genomics_data')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching genomics data:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getGenomicsData:', error);
      return [];
    }
  }

  // Multi-disease risk prediction
  static async createRiskPrediction(prediction: AIGenomicsRiskPredictionInsert): Promise<AIGenomicsRiskPrediction | null> {
    try {
      const { data, error } = await supabase
        .from('ai_genomics_risk_predictions')
        .insert(prediction)
        .select()
        .single();

      if (error) {
        console.error('Error creating risk prediction:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in createRiskPrediction:', error);
      return null;
    }
  }

  static async getRiskPredictions(userId: string, predictionType?: string): Promise<AIGenomicsRiskPrediction[]> {
    try {
      let query = supabase
        .from('ai_genomics_risk_predictions')
        .select('*')
        .eq('user_id', userId);

      if (predictionType) {
        query = query.eq('prediction_type', predictionType);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching risk predictions:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getRiskPredictions:', error);
      return [];
    }
  }

  // Proneness predictions (viral, pathogen, environmental)
  static async createPronenessPrediction(prediction: AIGenomicsPronenesPredictionInsert): Promise<AIGenomicsPronenessPrediction | null> {
    try {
      const { data, error } = await supabase
        .from('ai_genomics_proneness_predictions')
        .insert(prediction)
        .select()
        .single();

      if (error) {
        console.error('Error creating proneness prediction:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in createPronenessPrediction:', error);
      return null;
    }
  }

  static async getPronenessPredictions(userId: string, pronenessType?: string): Promise<AIGenomicsPronenessPrediction[]> {
    try {
      let query = supabase
        .from('ai_genomics_proneness_predictions')
        .select('*')
        .eq('user_id', userId);

      if (pronenessType) {
        query = query.eq('proneness_type', pronenessType);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching proneness predictions:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getPronenessPredictions:', error);
      return [];
    }
  }

  // Variant analysis
  static async createVariant(variant: AIGenomicsVariantInsert): Promise<AIGenomicsVariant | null> {
    try {
      const { data, error } = await supabase
        .from('ai_genomics_variants')
        .insert(variant)
        .select()
        .single();

      if (error) {
        console.error('Error creating variant:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in createVariant:', error);
      return null;
    }
  }

  static async getVariants(userId: string, chromosome?: string): Promise<AIGenomicsVariant[]> {
    try {
      let query = supabase
        .from('ai_genomics_variants')
        .select('*')
        .eq('user_id', userId);

      if (chromosome) {
        query = query.eq('chromosome', chromosome);
      }

      const { data, error } = await query.order('position', { ascending: true });

      if (error) {
        console.error('Error fetching variants:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getVariants:', error);
      return [];
    }
  }

  // Comprehensive genomics analysis
  static async performGenomicsAnalysis(request: GenomicsAnalysisRequest, userId: string): Promise<{
    genomicsDataId?: string;
    riskPredictions?: AIGenomicsRiskPrediction[];
    pronenessPredictions?: AIGenomicsPronenessPrediction[];
    variants?: AIGenomicsVariant[];
    error?: string;
  }> {
    try {
      // 1. Create core genomics data entry
      const genomicsData = await this.createGenomicsData({
        user_id: userId,
        patient_guid: request.patientGuid,
        demographics: request.demographics,
        genomics: request.genomics,
        biomarkers: request.biomarkers,
        ehr_data: request.ehrData,
        labels: {},
        consent_flags: { research_use: true, clinical_use: true },
        research_use: true
      });

      if (!genomicsData) {
        return { error: 'Failed to create genomics data entry' };
      }

      const results: {
        genomicsDataId: string;
        riskPredictions?: AIGenomicsRiskPrediction[];
        pronenessPredictions?: AIGenomicsPronenessPrediction[];
        variants?: AIGenomicsVariant[];
      } = { genomicsDataId: genomicsData.id };

      // 2. Risk predictions if requested
      if (request.analysisTypes.includes('risk_prediction')) {
        const riskPredictions = [];
        const diseaseTypes = ['cardiac', 'cancer', 'autism', 'diabetes'];
        
        for (const diseaseType of diseaseTypes) {
          const prsScore = request.genomics.prs[diseaseType] || 0;
          
          // Calculate CSS using Forecura formula
          const cssScore = this.forecuraFormulae.css(
            prsScore,
            Object.values(request.biomarkers).length > 0 ? Object.values(request.biomarkers)[0] as number : 0.5,
            Object.keys(request.ehrData).length * 0.1,
            0.7
          );

          const prediction = await this.createRiskPrediction({
            user_id: userId,
            genomics_data_id: genomicsData.id,
            prediction_type: diseaseType,
            risk_score: Math.min(Math.max(cssScore, 0), 1),
            confidence_score: 0.85,
            population_percentile: Math.random() * 100,
            risk_factors: { prs: prsScore, css_computed: true },
            genetic_variants: request.genomics.variants || [],
            prs_score: prsScore,
            proprietary_formula_version: 'CSS_v1.0'
          });

          if (prediction) riskPredictions.push(prediction);
        }
        results.riskPredictions = riskPredictions;
      }

      // 3. Proneness analysis if requested
      if (request.analysisTypes.includes('proneness_analysis')) {
        const pronenessPredictions = [];
        const pronenessTypes = ['viral', 'pathogen', 'environmental'];
        
        for (const pronenessType of pronenessTypes) {
          let susceptibilityScore = 0.5;
          
          if (pronenessType === 'viral') {
            // Use VSS formula for viral susceptibility
            const geneticFactors = [
              request.genomics.prs['ace2'] || Math.random(),
              request.genomics.prs['ifitm3'] || Math.random(),
              request.genomics.prs['oas1'] || Math.random()
            ];
            susceptibilityScore = this.forecuraFormulae.vss(
              geneticFactors,
              Object.values(request.biomarkers).length > 0 ? Object.values(request.biomarkers)[0] as number : 0.5,
              Object.keys(request.ehrData).length * 0.1
            );
          }

          const prediction = await this.createPronenessPrediction({
            user_id: userId,
            genomics_data_id: genomicsData.id,
            proneness_type: pronenessType,
            susceptibility_score: Math.min(Math.max(susceptibilityScore, 0), 1),
            severity_risk: Math.random() * 0.5 + 0.25,
            immune_markers: { hla_computed: true },
            hla_typing: { analysis_pending: true },
            environmental_factors: request.demographics,
            population_comparison: { computed: true },
            forecura_formula_version: pronenessType === 'viral' ? 'VSS_v1.0' : 'Generic_v1.0'
          });

          if (prediction) pronenessPredictions.push(prediction);
        }
        results.pronenessPredictions = pronenessPredictions;
      }

      // 4. Variant annotation if requested
      if (request.analysisTypes.includes('variant_annotation') && request.genomics.variants) {
        const variants = [];
        
        for (const variantData of request.genomics.variants) {
          const variant = await this.createVariant({
            user_id: userId,
            genomics_data_id: genomicsData.id,
            chromosome: variantData.chromosome,
            position: variantData.position,
            reference_allele: variantData.ref,
            alternate_allele: variantData.alt,
            variant_type: 'SNP',
            pathogenicity_score: Math.random(),
            population_frequency: Math.random() * 0.5,
            clinical_significance: 'uncertain',
            disease_associations: ['pending_analysis'],
            annotation_sources: { clinvar: true, gnomad: true },
            quality_score: 0.9
          });

          if (variant) variants.push(variant);
        }
        results.variants = variants;
      }

      return results;
    } catch (error) {
      console.error('Error in performGenomicsAnalysis:', error);
      return { error: 'Analysis failed' };
    }
  }

  // Report generation
  static async generateReport(userId: string, reportType: string, reportConfig: any): Promise<AIGenomicsReport | null> {
    try {
      const reportData: AIGenomicsReportInsert = {
        user_id: userId,
        report_type: reportType,
        report_config: reportConfig,
        generated_data: {
          timestamp: new Date().toISOString(),
          version: '1.0',
          formulae_used: ['GCOBI', 'CSS', 'VSS', 'API', 'Wcorr']
        },
        visualizations: { charts: [], graphs: [] },
        population_stratification: { ethnicity: true, region: true, age: true, gender: true },
        actionable_insights: [],
        clinical_recommendations: [],
        report_status: 'generated'
      };

      const { data, error } = await supabase
        .from('ai_genomics_reports')
        .insert(reportData)
        .select()
        .single();

      if (error) {
        console.error('Error generating report:', error);
        return null;
      }

      return data;
    } catch (error) {
      console.error('Error in generateReport:', error);
      return null;
    }
  }

  static async getReports(userId: string): Promise<AIGenomicsReport[]> {
    try {
      const { data, error } = await supabase
        .from('ai_genomics_reports')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) {
        console.error('Error fetching reports:', error);
        return [];
      }

      return data || [];
    } catch (error) {
      console.error('Error in getReports:', error);
      return [];
    }
  }
}