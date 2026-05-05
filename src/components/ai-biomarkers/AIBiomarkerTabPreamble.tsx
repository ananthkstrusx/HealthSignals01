import { useState } from "react";
import { ChevronDown, ChevronUp, Info } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { useAutoHidePanelSettings } from "@/contexts/AutoHidePanelContext";
import { cn } from "@/lib/utils";

interface AIBiomarkerTabPreambleProps {
  title: string;
  description: string;
  details?: string;
  interpretation?: string;
  icon?: React.ReactNode;
}

export function AIBiomarkerTabPreamble({ 
  title, 
  description, 
  details,
  interpretation,
  icon 
}: AIBiomarkerTabPreambleProps) {
  const [isOpen, setIsOpen] = useState(false);
  const { compactMode } = useAutoHidePanelSettings();
  const [isHovered, setIsHovered] = useState(false);

  // Compact mode - collapsed strip that expands on hover
  if (compactMode) {
    return (
      <div 
        className={cn(
          "rounded-lg bg-primary/5 border border-primary/20 mb-4 sm:mb-6 cursor-pointer transition-all duration-200",
          isHovered ? "p-3 sm:p-4" : "p-2"
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={() => setIsHovered(!isHovered)}
      >
        {!isHovered ? (
          <div className="flex items-center gap-2 text-muted-foreground">
            <div className="p-1 rounded bg-primary/10 shrink-0">
              {icon || <Info className="h-3 w-3 text-primary" />}
            </div>
            <span className="text-xs font-medium truncate">{title}</span>
            <ChevronDown className="w-3 h-3 ml-auto opacity-50" />
          </div>
        ) : (
          <div className="flex items-start gap-2 sm:gap-3 animate-in fade-in-0 duration-150">
            <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 shrink-0">
              {icon || <Info className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <h3 className="font-semibold text-sm sm:text-base text-foreground">{title}</h3>
                <ChevronUp className="w-3 h-3 text-muted-foreground" />
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{description}</p>
              
              {(details || interpretation) && (
                <Collapsible open={isOpen} onOpenChange={setIsOpen}>
                  <CollapsibleTrigger className="flex items-center gap-1 text-xs text-primary mt-2 hover:underline min-h-[32px]">
                    {isOpen ? (
                      <>
                        <ChevronUp className="h-3 w-3" />
                        Hide details
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-3 w-3" />
                        How to interpret results
                      </>
                    )}
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2 space-y-2">
                    {details && (
                      <div className="text-xs sm:text-sm text-muted-foreground bg-background/50 p-2 sm:p-3 rounded border leading-relaxed">
                        {details}
                      </div>
                    )}
                    {interpretation && (
                      <div className="text-xs sm:text-sm text-muted-foreground bg-green-50 dark:bg-green-950/20 p-2 sm:p-3 rounded border border-green-200 dark:border-green-800 leading-relaxed">
                        <span className="font-medium text-green-700 dark:text-green-400">Interpretation Guide:</span>{" "}
                        {interpretation}
                      </div>
                    )}
                  </CollapsibleContent>
                </Collapsible>
              )}
            </div>
          </div>
        )}
      </div>
    );
  }

  // Normal mode - full display
  return (
    <div className="p-3 sm:p-4 rounded-lg bg-primary/5 border border-primary/20 mb-4 sm:mb-6">
      <div className="flex items-start gap-2 sm:gap-3">
        <div className="p-1.5 sm:p-2 rounded-lg bg-primary/10 shrink-0">
          {icon || <Info className="h-4 w-4 sm:h-5 sm:w-5 text-primary" />}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-sm sm:text-base text-foreground mb-1">{title}</h3>
          <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{description}</p>
          
          {(details || interpretation) && (
            <Collapsible open={isOpen} onOpenChange={setIsOpen}>
              <CollapsibleTrigger className="flex items-center gap-1 text-xs text-primary mt-2 hover:underline min-h-[32px]">
                {isOpen ? (
                  <>
                    <ChevronUp className="h-3 w-3" />
                    Hide details
                  </>
                ) : (
                  <>
                    <ChevronDown className="h-3 w-3" />
                    How to interpret results
                  </>
                )}
              </CollapsibleTrigger>
              <CollapsibleContent className="mt-2 space-y-2">
                {details && (
                  <div className="text-xs sm:text-sm text-muted-foreground bg-background/50 p-2 sm:p-3 rounded border leading-relaxed">
                    {details}
                  </div>
                )}
                {interpretation && (
                  <div className="text-xs sm:text-sm text-muted-foreground bg-green-50 dark:bg-green-950/20 p-2 sm:p-3 rounded border border-green-200 dark:border-green-800 leading-relaxed">
                    <span className="font-medium text-green-700 dark:text-green-400">Interpretation Guide:</span>{" "}
                    {interpretation}
                  </div>
                )}
              </CollapsibleContent>
            </Collapsible>
          )}
        </div>
      </div>
    </div>
  );
}
// Preamble content definitions for all AI Biomarkers tabs
export const biomarkerTabPreambles = {
  // Forecura Scan Tabs
  liveScan: {
    title: "Live Biomarker Scan",
    description: "Capture real-time vitals and biomarkers using your device's camera. Our SpectraSense technology analyzes subtle color changes in your skin to extract physiological signals non-invasively.",
    details: "Position your face within the frame, ensure good lighting, and remain still for 30-60 seconds. The AI analyzes blood volume pulse from reflected light to derive heart rate, HRV, blood pressure estimates, SpO2, and other biomarkers.",
    interpretation: "Green indicators show values in healthy range. Yellow suggests monitoring needed. Red indicates values outside normal range requiring attention. Confidence scores show measurement reliability (>80% = high confidence)."
  },
  understanding: {
    title: "Understanding Vitals & Biomarkers",
    description: "Educational resource explaining what each vital sign and biomarker represents, their normal ranges, and clinical significance. Learn how these measurements reflect your body's physiological state.",
    details: "This section covers the science behind SpectraSense technology, how optical measurements translate to physiological parameters, and the peer-reviewed research supporting these methods.",
    interpretation: "Reference ranges shown are population-based averages. Individual baselines may vary based on age, gender, fitness level, and health conditions. Always consult healthcare providers for personalized interpretation."
  },
  circadian: {
    title: "Circadian Rhythm Analysis",
    description: "Track your body's internal clock patterns across 24-hour cycles. Circadian rhythms influence heart rate, blood pressure, hormone levels, and cognitive performance throughout the day.",
    details: "Your circadian profile is built from multiple scans taken at different times. The system identifies your chronotype (morning/evening preference), optimal activity windows, and potential circadian disruptions.",
    interpretation: "Peak performance windows suggest best times for cognitive tasks. Rest windows indicate ideal sleep preparation times. Misalignment scores show how well your schedule matches your natural rhythm."
  },
  hrv: {
    title: "Heart Rate Variability (HRV) Analysis",
    description: "HRV measures the variation in time between heartbeats, reflecting autonomic nervous system function. Higher HRV generally indicates better cardiovascular fitness and stress resilience.",
    details: "Key metrics include SDNN (overall variability), RMSSD (parasympathetic activity), and LF/HF ratio (sympatho-vagal balance). Time-domain, frequency-domain, and non-linear analyses provide comprehensive ANS assessment.",
    interpretation: "Higher RMSSD and SDNN values typically indicate good recovery and low stress. LF/HF ratio >2 may suggest stress dominance. Trends over time are more meaningful than single measurements."
  },
  aiInterpretation: {
    title: "AI-Powered Interpretation",
    description: "Our AI analyzes your biomarker patterns holistically, identifying correlations and providing personalized insights that go beyond individual metric thresholds.",
    details: "The AI considers your historical baselines, demographic factors, time-of-day variations, and inter-biomarker relationships to generate contextual health insights and actionable recommendations.",
    interpretation: "AI insights are categorized by confidence level and urgency. High-confidence insights are based on clear patterns in your data. Recommendations are educational and should be discussed with your healthcare provider."
  },
  healthAlerts: {
    title: "Personalized Health Alerts",
    description: "Receive notifications when your biomarkers show significant changes from your personal baseline or exceed clinical thresholds. Alerts are prioritized by severity and actionability.",
    details: "Alert thresholds adapt to your individual patterns over time. Critical alerts trigger immediately for values significantly outside safe ranges. Trend alerts detect gradual changes that may indicate emerging concerns.",
    interpretation: "🔴 Critical: Immediate attention recommended. 🟠 Warning: Monitor closely. 🟡 Advisory: Worth noting. Acknowledge alerts to track your health awareness and response patterns."
  },
  goalsTracker: {
    title: "Health Goals Tracker",
    description: "Set personalized health targets for key biomarkers and track your progress over time. Goals are linked to your scan history to show real improvement trends.",
    details: "Goals can be set for heart rate, blood pressure, HRV, and other measurable parameters. The system tracks progress percentage, streak consistency, and provides motivational insights.",
    interpretation: "Progress bars show how close you are to targets. Streaks reward consistent scanning behavior. Milestone badges celebrate achievements and help maintain motivation."
  },
  
  // Super User Tabs
  blandAltman: {
    title: "Bland-Altman Statistical Analysis",
    description: "Bland-Altman plots assess agreement between SpectraSense measurements and reference devices. This gold-standard method reveals systematic bias and limits of agreement for clinical validation.",
    details: "The plot shows difference vs. mean for paired measurements. Bias line indicates systematic offset. 95% limits of agreement (±1.96 SD) show expected measurement variability. Points outside limits may indicate outliers.",
    interpretation: "Bias near zero indicates good accuracy. Narrow limits of agreement indicate good precision. Proportional bias (diagonal trend) suggests calibration needed at certain ranges."
  },
  layeredCorrection: {
    title: "Multi-Layer Signal Correction",
    description: "View and configure the correction pipeline that transforms raw SpectraSense signals into calibrated biomarker values. Each layer addresses specific error sources.",
    details: "Layers include: motion artifact removal, ambient light compensation, skin tone normalization, device-specific calibration, temporal smoothing, and physiological coherence validation.",
    interpretation: "Correction factors show how much each layer adjusts raw values. Higher correction factors may indicate challenging measurement conditions. Stability scores reflect signal quality after processing."
  },
  vfSqi: {
    title: "VitalFusion Signal Quality Index",
    description: "VF-SQI quantifies the reliability of each biomarker measurement based on signal characteristics, motion artifacts, lighting conditions, and physiological plausibility.",
    details: "SQI components: SNR (signal-to-noise), motion index, illumination stability, face detection confidence, and inter-beat consistency. Overall SQI combines weighted components.",
    interpretation: "SQI >80%: High confidence results. 60-80%: Usable with caution. <60%: Consider rescanning. Individual component scores help identify improvement areas."
  },
  hrvMLTraining: {
    title: "HRV ML Model Training",
    description: "Train and fine-tune machine learning models for HRV analysis using validated datasets. Improve model accuracy for specific populations or conditions.",
    details: "Training options include transfer learning from base models, hyperparameter optimization, cross-validation strategies, and feature importance analysis. Models are versioned and tracked.",
    interpretation: "Training metrics: MAE (lower is better), R² (closer to 1 is better), calibration curves. Test on held-out data before deployment."
  },
  comprehensiveML: {
    title: "Comprehensive ML Orchestration",
    description: "Central dashboard for managing all ML models across the biomarker pipeline. Monitor model performance, schedule retraining, and coordinate model updates.",
    details: "Features include model registry, A/B testing framework, drift detection, automated retraining triggers, and rollback capabilities. All model changes are logged for audit.",
    interpretation: "Model health indicators show deployment status. Performance trends help identify degradation. Drift alerts trigger when input distributions shift."
  },
  accuracy95: {
    title: "95% Accuracy Fine-Tuning",
    description: "Advanced fine-tuning workflow targeting ≥95% accuracy for clinical-grade biomarker predictions. Uses ensemble methods and uncertainty quantification.",
    details: "Techniques include ensemble stacking, Bayesian optimization, calibration tuning, and selective prediction (abstaining on low-confidence cases). Requires validated ground truth data.",
    interpretation: "Accuracy is reported with confidence intervals. Calibration plots show reliability of uncertainty estimates. Coverage analysis shows what percentage of cases meet accuracy targets."
  },
  fdaValidation: {
    title: "FDA Validation Framework",
    description: "Regulatory validation tools for FDA 510(k) and De Novo submissions. Generate validation reports, traceability matrices, and clinical evidence packages.",
    details: "Supports predicate device comparison, substantial equivalence documentation, clinical study design, adverse event tracking, and post-market surveillance planning.",
    interpretation: "Validation status indicators show completeness. Gap analysis identifies missing documentation. Timeline projections estimate submission readiness."
  },
  mlTraining: {
    title: "ML Model Training",
    description: "Train biomarker prediction models from scratch or fine-tune existing models. Configure architectures, loss functions, and training schedules.",
    details: "Supported architectures: CNN, LSTM, Transformer, and hybrid models. Data augmentation, regularization, and early stopping strategies available. GPU/TPU acceleration supported.",
    interpretation: "Training curves show loss progression. Validation metrics prevent overfitting. Best checkpoint selection based on validation performance."
  },
  raiFinetuning: {
    title: "Responsible AI Fine-Tuning",
    description: "Ensure fairness, transparency, and safety in biomarker AI models. Audit for demographic bias, generate explainability reports, and implement safety constraints.",
    details: "Tools include fairness metrics (equalized odds, demographic parity), SHAP explanations, adversarial robustness testing, and safety boundary enforcement.",
    interpretation: "Fairness scores near 1.0 indicate equal performance across groups. Explanation quality metrics show interpretability. Safety violations are flagged for review."
  },
  llmInterpretation: {
    title: "LLM Interpretation Engine",
    description: "Configure large language models for generating natural language interpretations of biomarker results. Fine-tune prompts, templates, and response formatting.",
    details: "LLM settings include temperature, max tokens, system prompts, and output validation rules. A/B testing framework compares interpretation quality across model versions.",
    interpretation: "Quality metrics: medical accuracy, readability score, user satisfaction ratings. Hallucination detection flags potentially incorrect statements."
  },

  // Multi-Scan Module Tabs
  multiScanOnboarding: {
    title: "Participant Onboarding",
    description: "Register new participants for multi-scan biomarker studies. Collect demographic information, assign unique identifiers, and configure scan protocols for each participant.",
    details: "Onboarding captures essential data: name, age, gender, health conditions, medications, and consent status. Each participant receives a unique ID for tracking across multiple scan sessions. Group assignments enable cohort-based analysis.",
    interpretation: "Green checkmarks indicate completed required fields. Yellow warnings show optional fields that improve data quality. Participant status shows 'Active', 'Pending Consent', or 'Inactive'."
  },
  multiScanSpectraSense: {
    title: "SpectraSense™ Multi-Scan",
    description: "Conduct biomarker scans for registered participants using SpectraSense technology. Supports batch scanning workflows for clinical studies and research protocols.",
    details: "Select a participant from the registry, position them for scanning, and capture vitals and biomarkers. The system tracks scan quality, timestamps, and environmental conditions. Multiple scans per participant enable longitudinal tracking.",
    interpretation: "Scan quality indicator: ≥90% = Excellent, 70-89% = Good, <70% = Rescan recommended. Confidence scores per biomarker show measurement reliability. Deviation alerts highlight values outside participant's personal baseline."
  },
  multiScanManagement: {
    title: "Participant Management",
    description: "View, edit, and manage all registered participants. Track scan history, update profiles, manage consent status, and organize participants into study groups.",
    details: "Management features include: participant search and filtering, bulk status updates, group assignments, scan scheduling, and data export. Archive inactive participants while preserving their historical data.",
    interpretation: "Activity indicators show days since last scan. Compliance scores track scheduled vs completed scans. Risk flags highlight participants with concerning biomarker trends."
  },
  multiScanResults: {
    title: "Scan Results & Analytics",
    description: "Analyze biomarker results across participants and time periods. Generate comparative reports, identify trends, and export data for research analysis.",
    details: "Results views include: individual participant trends, cohort comparisons, statistical summaries, and outlier detection. Export formats support CSV, Excel, and research-standard formats. Visualizations include time-series charts, box plots, and correlation matrices.",
    interpretation: "Population percentiles show how each participant compares to the cohort. Trend arrows indicate improvement (↑ green) or decline (↓ red). Statistical significance markers (*p<0.05, **p<0.01) highlight meaningful differences."
  },
  multiScanCloudSync: {
    title: "Cloud Sync Manager",
    description: "Synchronize participant data and scan results with secure cloud storage. Manage offline data, resolve sync conflicts, and ensure data integrity across devices.",
    details: "Cloud sync features: automatic background sync, conflict resolution, bandwidth optimization, and encryption in transit. Sync logs track all data transfers. Offline mode queues changes for later sync.",
    interpretation: "Sync status: ✓ Synced (all data current), ⟳ Syncing (transfer in progress), ⚠ Pending (offline changes queued), ✗ Error (requires attention). Last sync timestamp shows data freshness."
  },
  multiScanVFSQI: {
    title: "VitalFusion Signal Quality Index",
    description: "Monitor and analyze signal quality across all multi-scan sessions. Identify systematic issues, optimize scanning protocols, and maintain data quality standards.",
    details: "SQI dashboard aggregates quality metrics across participants and sessions. Identifies problematic devices, environmental factors, or operator techniques affecting scan quality. Quality thresholds are configurable per study protocol.",
    interpretation: "Aggregate SQI trends show overall study data quality. Device-specific reports identify equipment needing calibration. Operator metrics help identify training needs. Session rejection rates indicate protocol compliance."
  },

  // AI ECG Module Tabs
  ecgRealTime: {
    title: "Real-Time ECG Analysis",
    description: "Capture and analyze ECG signals in real-time using your device's camera or connected ECG sensors. AI algorithms detect arrhythmias, abnormal rhythms, and cardiac anomalies instantly.",
    details: "Position your finger on the camera lens or connect an ECG device. The system extracts cardiac waveforms using photoplethysmography (PPG) or direct electrical signals. Analysis includes P-wave, QRS complex, and T-wave morphology assessment.",
    interpretation: "Normal sinus rhythm shown in green. Yellow indicates minor variations. Red flags potential arrhythmias requiring attention. Confidence score reflects signal quality and analysis reliability."
  },
  ecgImageAnalysis: {
    title: "ECG Image Analysis",
    description: "Upload ECG printouts or screenshots for AI-powered interpretation. Our deep learning models analyze 12-lead ECGs to detect patterns indicative of cardiac conditions.",
    details: "Supported formats: PDF, PNG, JPG of standard 12-lead ECG printouts. The AI identifies lead positions, extracts waveforms, measures intervals (PR, QRS, QT), and classifies rhythm patterns.",
    interpretation: "Analysis results show detected conditions with confidence percentages. Color-coded severity: green (normal), yellow (borderline), red (abnormal). Always correlate with clinical context."
  },
  ecgImageResults: {
    title: "Image Analysis Results",
    description: "View detailed results from uploaded ECG image analyses. Access historical analyses, compare multiple ECGs, and track changes over time.",
    details: "Results include waveform measurements, rhythm classification, detected abnormalities, and AI-generated clinical interpretation. Export options for sharing with healthcare providers.",
    interpretation: "Trend arrows show changes from previous ECGs. Highlighted values indicate parameters outside normal ranges. Comparison view helps identify progression or improvement."
  },
  ecgLiveFeed: {
    title: "Live ECG Feed",
    description: "Continuous real-time ECG monitoring for extended observation periods. Ideal for detecting intermittent arrhythmias and monitoring heart rhythm during activities.",
    details: "Supports continuous monitoring from 5 minutes to 24 hours. Automatic event detection flags significant rhythm changes. Heart rate variability analysis runs in parallel.",
    interpretation: "Event markers highlight detected arrhythmias with timestamps. Heart rate trend shows variability over time. Alert thresholds can be customized for individual patients."
  },
  ecgLiveResults: {
    title: "Live Feed Results",
    description: "Review results from live ECG monitoring sessions. Access detected events, heart rate trends, and AI-generated session summaries.",
    details: "Session summary includes: total duration, average heart rate, detected events (PVCs, PACs, pauses), HRV metrics, and overall rhythm assessment. Events can be annotated for follow-up.",
    interpretation: "Event density (events/hour) indicates arrhythmia burden. HRV metrics reflect autonomic balance. Session quality score shows data reliability."
  },
  ecgAdvancedMetrics: {
    title: "Advanced Cardiac Metrics",
    description: "Deep analysis of cardiac parameters beyond basic ECG interpretation. Includes HRV analysis, QT dispersion, T-wave alternans, and cardiac risk indices.",
    details: "Advanced metrics: SDNN, RMSSD, pNN50, LF/HF ratio, QTc (Bazett, Fridericia), QT dispersion, signal-averaged ECG parameters, and late potential detection.",
    interpretation: "Reference ranges provided for each metric. Population percentiles show where values fall. Risk stratification combines multiple metrics for comprehensive cardiac assessment."
  },
  ecgBiomarkerIntegration: {
    title: "ECG-Biomarker Integration",
    description: "Correlate ECG findings with blood biomarkers for comprehensive cardiac assessment. Integrates troponin, BNP, electrolytes, and metabolic markers with electrical patterns.",
    details: "Fusion analysis combines ECG abnormalities with biomarker levels to improve diagnostic accuracy. Useful for detecting ischemia, heart failure, and electrolyte-related arrhythmias.",
    interpretation: "Concordance score shows agreement between ECG and biomarker findings. Discordant results may warrant further investigation. Risk scores incorporate both data types."
  },
  ecgMLTraining: {
    title: "ECG ML Model Training",
    description: "Train and fine-tune machine learning models for ECG interpretation. Customize models for specific patient populations or rare arrhythmia detection.",
    details: "Training options: transfer learning from pre-trained cardiac models, custom architecture design, data augmentation for rare events, and cross-validation strategies.",
    interpretation: "Model performance: sensitivity (detecting true positives), specificity (avoiding false positives), AUC-ROC (overall discrimination). Compare against baseline models."
  },
  ecgLLMInterpretation: {
    title: "LLM ECG Interpretation",
    description: "Generate natural language ECG reports using large language models. Customize report formats for different audiences: clinicians, patients, or research.",
    details: "LLM settings control verbosity, technical detail level, and inclusion of recommendations. Reports can be generated in multiple languages. Template library for common formats.",
    interpretation: "Report quality metrics: clinical accuracy, completeness, readability. Human review flags for complex or uncertain cases. Version control tracks report iterations."
  },
  ecgRealWorldValidation: {
    title: "Real-World Validation",
    description: "Validate ECG AI models against real-world clinical outcomes. Track prediction accuracy, calibration, and performance across diverse patient populations.",
    details: "Validation framework: prospective outcome tracking, comparison with cardiologist interpretations, subgroup analysis by demographics, and continuous performance monitoring.",
    interpretation: "Calibration plots show predicted vs actual outcomes. Subgroup performance identifies potential bias. Drift detection alerts to model degradation over time."
  },
  ecgModelEvaluation: {
    title: "Model Evaluation",
    description: "Comprehensive evaluation of ECG AI model performance. Includes accuracy metrics, confusion matrices, ROC curves, and clinical utility assessments.",
    details: "Evaluation suite: per-class performance, threshold optimization, clinical decision curve analysis, and comparison across model versions. Supports A/B testing framework.",
    interpretation: "Optimal threshold balances sensitivity and specificity for clinical use. Net benefit curves show clinical utility across risk thresholds. Version comparison guides model selection."
  },
  ecgPerformanceMetrics: {
    title: "Performance Metrics Dashboard",
    description: "Monitor real-time performance of ECG AI systems. Track latency, throughput, error rates, and resource utilization for production deployments.",
    details: "Metrics include: inference latency (p50, p95, p99), daily scan volume, error rates by type, GPU/CPU utilization, and queue depths. Alerting for anomalies.",
    interpretation: "SLA compliance indicators show operational health. Latency trends help capacity planning. Error categorization guides debugging and improvement efforts."
  },

  // Senior Care Hub Tabs
  seniorView: {
    title: "Senior Health Dashboard",
    description: "Your personalized health dashboard showing vitals, biomarkers, and wellness indicators from Forecura Vytalynx scans. Track your health trends and receive AI-powered insights.",
    details: "Dashboard displays: heart rate, blood pressure, SpO2, glucose, cholesterol, and composite health scores. Data comes from your Forecura Vytalynx scans and connected devices. Historical trends show your progress over time.",
    interpretation: "Green indicators mean values are in healthy range for your age and profile. Yellow suggests monitoring. Red values need attention. AI insights provide personalized recommendations based on your patterns."
  },
  seniorHistory: {
    title: "Health History",
    description: "Complete timeline of your health measurements, AI analyses, and care events. Track how your health has evolved over days, weeks, and months.",
    details: "History includes all Forecura Vytalynx scans, alerts, clinical notes from care team, and resolved health events. Filter by date range, biomarker type, or event category. Export for sharing with healthcare providers.",
    interpretation: "Trend lines show improvement (upward green) or decline (downward red). Event markers highlight significant health events. Annotations from care team provide clinical context."
  },
  seniorConsent: {
    title: "Senior Consent Management",
    description: "Manage who can access your health data. View and control permissions granted to physicians, family members, and care team. HIPAA/PDPA compliant consent management.",
    details: "See all individuals with access to your data, their access level (view only, full access), and when access was granted. Revoke access at any time. Audit log shows who accessed your data and when.",
    interpretation: "Active (green) means currently authorized. Pending (yellow) awaiting your approval. Expired (gray) access has ended. Revoked (red) you removed their access."
  },
  familyView: {
    title: "Family Member Dashboard",
    description: "Monitor your loved one's health with their consent. See summarized vitals, alerts, and wellness status. Stay connected and informed about their wellbeing.",
    details: "View shows: current health status, recent vital trends, active alerts, care team contacts, and communication tools. Respects senior's privacy preferences for what family can see.",
    interpretation: "Status indicators: Stable (green), Needs Attention (yellow), Urgent (red). Alert badges show unread notifications. Last activity shows when senior was last active."
  },
  caregiverView: {
    title: "Caregiver/Physician Dashboard",
    description: "Clinical dashboard for physicians managing senior patients. View patient panels, recent vitals from Forecura Vytalynx, alerts, and care coordination tools.",
    details: "Patient list shows all seniors under your care with consent. Quick access to vitals, biomarkers, cognitive assessments, and care plans. Integrated messaging and video consultation scheduling.",
    interpretation: "Risk stratification colors: Low (green), Moderate (yellow), High (orange), Critical (red). Priority queue ranks patients by urgency. Pending actions show items requiring your attention."
  },
  nurseView: {
    title: "Nurse Dashboard",
    description: "Nursing workflow dashboard for daily care activities. Track medication administration, vital monitoring schedules, and shift handoffs.",
    details: "Task list shows: scheduled vitals, medication reminders, care activities, and documentation requirements. Shift handover tool ensures continuity. Alert escalation to physicians when needed.",
    interpretation: "Task status: Pending (gray), In Progress (blue), Completed (green), Overdue (red). Priority badges indicate urgency. Patient acuity scores guide attention allocation."
  },
  videoConsults: {
    title: "Video Consultations",
    description: "Manage telehealth video consultations with seniors. Schedule, conduct, and review recorded consultations. Integrated with Microsoft Teams.",
    details: "Schedule consultations with calendar integration. Join video calls directly from dashboard. Access recordings with consent. Generate consultation summaries using AI.",
    interpretation: "Consultation status: Scheduled (blue), In Progress (green), Completed (gray), Missed (red). Recording availability shows archived sessions. AI summaries highlight key discussion points."
  },
  adminPanel: {
    title: "Care Management Admin",
    description: "Administrative dashboard for managing senior care program. User management, care team assignments, and program analytics.",
    details: "Admin functions: add/remove seniors and staff, assign care teams, configure alert thresholds, view program statistics, and generate compliance reports.",
    interpretation: "Program metrics: active seniors, staff ratios, alert response times, satisfaction scores. Compliance indicators show regulatory adherence. Capacity planning data guides resource allocation."
  },
  alertsEngine: {
    title: "Risk Alert Engine",
    description: "Real-time alert management for senior health events. Prioritize, acknowledge, and respond to health alerts. Configure alert rules and escalation paths.",
    details: "Alert sources: vital sign thresholds, trend deviations, missed medications, fall detection, and AI-predicted risks. Customizable rules per senior. Escalation to family and emergency services.",
    interpretation: "Alert severity: Info (blue), Warning (yellow), High Priority (orange), Critical (red). Response time tracking ensures timely intervention. Resolution notes document actions taken."
  },
  cameraManagement: {
    title: "External Camera Management",
    description: "Configure and manage external cameras for non-contact vital monitoring. Infrastructure setup for facility-wide health screening.",
    details: "Camera setup: device registration, positioning guidance, calibration, and network configuration. Monitor camera health, video quality, and coverage areas. No patient data storage - real-time processing only.",
    interpretation: "Camera status: Online (green), Offline (red), Degraded (yellow). Quality scores reflect image clarity for vital extraction. Coverage maps show monitored areas."
  },
  mlTrainingSenior: {
    title: "ML Training Dashboard",
    description: "Train VitalFusion AI models for senior care applications. Optimize for elderly physiology, medication effects, and age-related baseline adjustments.",
    details: "Training focuses: age-adjusted vital ranges, medication impact modeling, frailty detection, fall prediction, and cognitive decline patterns. Uses anonymized senior data with consent.",
    interpretation: "Model performance by age group shows optimization effectiveness. Bias audits ensure fair performance across demographics. Validation against geriatric standards."
  },
  autoTrainSenior: {
    title: "Auto-Train Pipeline",
    description: "Automated model retraining pipeline for continuous improvement. Triggers based on data drift, new validated labels, or scheduled intervals.",
    details: "Auto-train monitors: prediction drift, label quality, data volume thresholds. Automated validation against holdout sets. Rollback capability if performance degrades.",
    interpretation: "Pipeline status: Idle (gray), Training (blue), Validating (yellow), Deployed (green), Failed (red). Performance trends show model evolution. Alerts for significant changes."
  },
  syntheticData: {
    title: "Synthetic Data Generator",
    description: "Generate synthetic senior health data for model training and testing. Preserves statistical properties while ensuring privacy compliance.",
    details: "Generates realistic vital patterns, disease progressions, and edge cases. Configurable for specific conditions (heart failure, diabetes, dementia). Validated against real distributions.",
    interpretation: "Fidelity scores show how well synthetic data matches real patterns. Privacy metrics ensure no re-identification risk. Utility scores measure training effectiveness."
  },
  llmInsights: {
    title: "LLM Health Insights",
    description: "Generate personalized health insights and recommendations using large language models. Natural language summaries for seniors, families, and clinicians.",
    details: "Insight types: daily health summaries, trend explanations, medication reminders, lifestyle recommendations, and alert explanations. Adjustable complexity for different audiences.",
    interpretation: "Insight confidence shows AI certainty. Sources cited indicate data basis. Actionability score rates how practical recommendations are. Feedback improves future insights."
  },
  calibrationSenior: {
    title: "Calibration Panel",
    description: "Calibrate VitalFusion AI for individual seniors. Adjust for skin tone, medication effects, and personal baseline variations.",
    details: "Calibration uses reference measurements from clinical devices. Fitzpatrick skin type adjustment, medication correction factors, and personal baseline learning over time.",
    interpretation: "Calibration quality: Excellent (≥90%), Good (70-89%), Fair (50-69%), Needs Recalibration (<50%). Drift indicators show when recalibration needed."
  },

  // ==========================================
  // ADVANCED AI SERVICES MODULE PREAMBLES
  // ==========================================

  // VitalFusion AI Tabs
  vfOverview: {
    title: "VitalFusion Overview",
    description: "Comprehensive real-time health assessment combining SpectraSense video analysis with AI-powered biomarker extraction. View your complete health snapshot including vitals, metabolic markers, and cognitive indicators.",
    details: "VitalFusion captures 30-60 seconds of facial video to extract heart rate, HRV, blood pressure, SpO2, and derived biomarkers. Multi-modal fusion combines visual signals with temporal patterns for comprehensive health assessment.",
    interpretation: "Health score (0-100) summarizes overall wellness. Individual metrics use traffic light colors: green (healthy), yellow (monitor), red (attention needed). Confidence scores indicate measurement reliability."
  },
  vfVitals: {
    title: "Vital Signs Analysis",
    description: "Core physiological parameters extracted from video analysis: heart rate, respiratory rate, blood pressure, and oxygen saturation. Real-time monitoring with trend analysis.",
    details: "Vitals are extracted using photoplethysmography (PPG) signals from facial blood flow variations. Heart rate and HRV from pulse detection, BP from pulse transit time, SpO2 from dual-wavelength analysis.",
    interpretation: "Normal ranges adjust for age and activity level. Trend arrows show direction of change. Confidence bands indicate measurement precision. Compare against your personal baseline for context."
  },
  vfMetabolic: {
    title: "Metabolic Biomarkers",
    description: "Estimated metabolic health indicators including hemoglobin, glucose, HbA1c, and cholesterol derived from spectral analysis of skin reflectance patterns.",
    details: "Metabolic markers inferred from optical properties correlating with blood composition. Hemoglobin from color saturation, glucose from tissue hydration patterns. Research-grade estimates for screening purposes.",
    interpretation: "⚠️ Metabolic estimates are screening tools, not diagnostic. Green indicates low risk, yellow suggests follow-up testing, red warrants clinical evaluation. Always confirm with laboratory tests."
  },
  vfElectrolytes: {
    title: "Electrolyte Indicators",
    description: "Estimated electrolyte balance markers including sodium, potassium, and hydration status derived from skin conductance and color analysis patterns.",
    details: "Electrolyte indicators use advanced spectral analysis of skin properties. Hydration from skin turgor signals, sodium/potassium from electrical impedance correlates. Validated against clinical reference ranges.",
    interpretation: "Electrolyte estimates support hydration monitoring. Normal (green), borderline (yellow), concerning (red). Useful for athletes, elderly, and chronic condition monitoring. Clinical validation recommended for abnormals."
  },
  vfNeuroRisk: {
    title: "Neuro-Risk Assessment",
    description: "AI-powered neurological risk indicators derived from facial micro-expressions, eye movement patterns, and autonomic nervous system signals.",
    details: "Neuro-risk combines HRV patterns, facial symmetry analysis, pupil response, and cognitive performance markers. Risk scores for neurodegenerative conditions are research-grade screening tools.",
    interpretation: "Risk scores are percentile-based (0-100). Low (<30): minimal concern. Moderate (30-60): consider monitoring. High (>60): recommend specialist evaluation. Not diagnostic—screening only."
  },
  vfCognitive: {
    title: "Cognitive Assessment",
    description: "Evaluate cognitive function through interactive tests measuring attention, memory, language, and executive function. Integrated with VitalFusion biomarkers for holistic brain health assessment.",
    details: "Cognitive battery includes: reaction time, digit span, word recall, pattern recognition, and executive function tasks. Scores normalized by age. Trends more meaningful than single assessments.",
    interpretation: "Domain scores (0-100): >80 optimal, 60-80 normal, 40-60 mild impairment, <40 significant impairment. CAS++ composite combines all domains. Compare against your baseline for personal trends."
  },
  vfComposite: {
    title: "Composite Health Scores",
    description: "Integrated health indices combining multiple biomarkers into actionable composite scores: Cardiometabolic Index, Stress-Recovery Score, Vascular Age, and Respiratory Health Score.",
    details: "Composite scores use weighted combinations of related biomarkers validated against clinical outcomes. Cardiometabolic from BP+glucose+cholesterol; Stress-Recovery from HRV+cortisol markers; Vascular Age from arterial stiffness indicators.",
    interpretation: "Composite scores simplify complex data. Green (excellent): top quartile. Yellow (good): average. Orange (fair): needs improvement. Red (poor): priority focus area. Track trends over time."
  },
  vfPipeline: {
    title: "VitalFusion Pipeline",
    description: "Advanced signal processing pipeline for biomarker extraction. View real-time processing stages, quality metrics, and algorithm performance for technical validation.",
    details: "Pipeline stages: video preprocessing, face detection, ROI extraction, signal filtering, artifact removal, feature extraction, ML inference, and post-processing. Each stage has quality checkpoints.",
    interpretation: "Pipeline health: all stages green = optimal. Yellow warnings indicate suboptimal conditions. Red errors may affect result quality. Processing time shows computational efficiency."
  },
  vfAutomated: {
    title: "Automated Analysis",
    description: "Hands-free automated scanning workflow for clinical environments. Configure scan intervals, alert thresholds, and automatic reporting for continuous health monitoring.",
    details: "Automated mode supports: scheduled scans, motion-triggered capture, batch processing, and continuous monitoring. Integrates with clinical workflows and EHR systems.",
    interpretation: "Automation status: Active (running), Paused (suspended), Scheduled (pending). Alert triggers show threshold breaches. Compliance rate tracks successful vs failed automated captures."
  },

  // AI Disease Progression Tabs
  dpCVD: {
    title: "Cardiovascular Disease Progression",
    description: "Track and predict cardiovascular disease progression using AI models trained on longitudinal patient data. Monitor risk trajectories and intervention effectiveness.",
    details: "CVD module tracks: Framingham risk score, arterial age, lipid trajectories, BP trends, and cardiac biomarkers. Progression models predict 5-year, 10-year outcomes. Intervention simulator shows treatment impact.",
    interpretation: "Risk trajectory: decreasing (green arrow), stable (yellow), increasing (red). Time-to-event predictions with confidence intervals. Compare against treatment scenarios to optimize care plans."
  },
  dpDiabetes: {
    title: "Diabetes & Prediabetes Progression",
    description: "Monitor glycemic control trajectories and predict diabetes progression. Track HbA1c trends, glucose patterns, and metabolic health indicators over time.",
    details: "Diabetes module: HbA1c trajectory modeling, time-in-range analysis, insulin sensitivity tracking, complication risk scoring (nephropathy, retinopathy, neuropathy). Lifestyle factor integration.",
    interpretation: "Progression risk: low (HbA1c stable <5.7%), moderate (trending 5.7-6.4%), high (>6.4% or rising). Complication risk scores guide screening frequency. Intervention impact shows projected outcomes."
  },
  dpLiver: {
    title: "Liver Disease Progression",
    description: "Track fatty liver disease, fibrosis progression, and liver function over time. AI models predict NAFLD/NASH progression and cirrhosis risk.",
    details: "Liver module: FIB-4 score trending, NAFLD fibrosis score, liver enzyme trajectories (ALT, AST, GGT), and elastography correlation. Risk stratification for advanced fibrosis.",
    interpretation: "Fibrosis stage: F0-F1 (green), F2 (yellow), F3-F4 (red). Progression velocity indicates stability vs advancement. Lifestyle interventions shown to reverse early-stage disease."
  },
  dpCOPD: {
    title: "COPD Progression Monitoring",
    description: "Track chronic obstructive pulmonary disease progression through lung function trends, exacerbation patterns, and symptom trajectories.",
    details: "COPD module: FEV1 decline tracking, GOLD stage progression, exacerbation frequency, CAT score trends, and 6-minute walk test correlation. Medication response monitoring.",
    interpretation: "FEV1 decline rate: normal aging (<30ml/year), accelerated (30-60ml/year), rapid (>60ml/year). Exacerbation risk: low (<1/year), moderate (1-2/year), high (>2/year)."
  },
  dpSettings: {
    title: "Progression Model Settings",
    description: "Configure disease progression models, alert thresholds, and reporting preferences. Customize risk calculations for patient-specific factors.",
    details: "Settings include: model selection (general vs population-specific), risk threshold customization, alert triggers, report scheduling, and data integration preferences.",
    interpretation: "Configuration status shows active settings. Model version indicates algorithm currency. Custom thresholds override defaults for personalized alerting."
  },

  // AI Dermatology Tabs
  dermBodyMapping: {
    title: "Body Area Mapping",
    description: "Select specific body areas for skin analysis using our interactive body map. Track skin conditions over time with precise anatomical location tracking.",
    details: "Interactive body map allows precise lesion localization. Supports front/back views, zoom for detailed areas, and historical comparison at same locations. ABCDE criteria assessment for lesions.",
    interpretation: "Location tracking enables trend analysis. New lesions flagged for attention. Changed lesions compared against baseline. Stable areas shown in green, changed in yellow, new in blue."
  },
  dermRealData: {
    title: "Real Data Analysis",
    description: "Analyze actual skin images using AI-powered dermatology models. Upload photos for condition classification, severity assessment, and treatment recommendations.",
    details: "Analysis includes: lesion segmentation, morphology classification, color analysis, border regularity assessment, and pattern recognition. Trained on diverse skin types (Fitzpatrick I-VI).",
    interpretation: "Confidence scores indicate AI certainty. Top differential diagnoses listed with probabilities. Red flags highlight concerning features. Always confirm with dermatologist for clinical diagnosis."
  },
  dermAllergy: {
    title: "Skin Allergy Detection",
    description: "Comprehensive allergy detection combining image analysis, symptom assessment, and lab data integration for accurate allergy diagnosis and management.",
    details: "Allergy module: contact dermatitis detection, urticaria classification, drug reaction screening, patch test correlation, and IgE marker integration. Cross-references common allergens.",
    interpretation: "Allergy probability scores guide testing. Common triggers listed by likelihood. Severity assessment: mild (localized), moderate (spreading), severe (systemic symptoms). Treatment protocols provided."
  },
  dermAdvancedAI: {
    title: "Advanced AI Modules",
    description: "State-of-the-art AI modules including melanin-aware analysis, edge-deployable classification, temporal monitoring, and bias-aware risk stratification.",
    details: "Advanced features: Fitzpatrick-calibrated models, skin tone normalization, temporal lesion tracking, multiclass disease classification, and regulatory-compliant risk scoring.",
    interpretation: "Melanin correction ensures accuracy across skin types. Temporal changes highlighted with delta scores. Risk stratification: benign (green), monitor (yellow), evaluate urgently (red)."
  },
  dermSkinGPT: {
    title: "SkinGPT LLM Interpretation",
    description: "Generate natural language dermatology reports using SkinGPT. Culturally adaptive narratives, patient education materials, and clinical documentation.",
    details: "SkinGPT features: modular report generation, differential diagnosis explanations, treatment rationale, patient-friendly summaries, and multilingual support. Fine-tuned on dermatology literature.",
    interpretation: "Report confidence indicates AI certainty. Clinical accuracy validated against dermatologist consensus. Patient summaries use 6th-grade reading level. Technical reports for clinical documentation."
  },
  dermSynthetic: {
    title: "Synthetic Data Generator",
    description: "Generate synthetic dermatology images for model training. Supports rare condition augmentation, skin tone diversity, and edge case generation.",
    details: "Synthetic generation: GAN-based realistic lesion synthesis, skin tone variation, lighting condition simulation, and artifact injection for robustness training. Privacy-preserving dataset creation.",
    interpretation: "Fidelity scores measure realism. Diversity metrics ensure representative training data. Utility validation confirms training effectiveness. No patient data used in generation."
  },

  // AI Neuro Psychiatry Tabs
  neuroDashboard: {
    title: "Neuropsychiatric Dashboard",
    description: "Comprehensive neuropsychiatric assessment dashboard combining cognitive testing, mood analysis, and biomarker integration for holistic mental health evaluation.",
    details: "Dashboard aggregates: cognitive domain scores, mood/affect indicators, anxiety markers, sleep quality, and stress biomarkers. Longitudinal tracking enables trend detection.",
    interpretation: "Overall neuropsych score (0-100): >80 optimal, 60-80 normal, 40-60 mild impairment, <40 significant concerns. Domain-specific scores guide targeted interventions."
  },
  neuroVitalFusion: {
    title: "VitalFusion Cognitive Panel",
    description: "Cognitive metrics derived from VitalFusion scans including attention indicators, fatigue markers, and stress-related biomarkers.",
    details: "VitalFusion cognitive panel: HRV-derived stress metrics, facial expression analysis, blink rate patterns, and autonomic balance indicators. Non-invasive cognitive state assessment.",
    interpretation: "Cognitive load: low (relaxed), moderate (engaged), high (stressed). Fatigue indicators track alertness. Stress markers correlate with HRV patterns. Use for wellness monitoring."
  },
  neuroDiagnostic: {
    title: "Diagnostic Engine",
    description: "AI-powered neuropsychiatric diagnostic support using validated assessment tools and machine learning models trained on clinical populations.",
    details: "Diagnostic engine: DSM-5 criteria mapping, symptom clustering, differential diagnosis generation, and severity scoring. Integrates PHQ-9, GAD-7, MMSE, and MoCA frameworks.",
    interpretation: "Diagnostic suggestions are decision support—not definitive diagnoses. Confidence scores indicate algorithmic certainty. Clinical correlation required. Always involve qualified clinicians."
  },
  neuroEEG: {
    title: "EEG Data Visualization",
    description: "Visualize and analyze EEG data for brain activity patterns. Supports uploaded EEG files and real-time streaming from compatible devices.",
    details: "EEG features: multi-channel visualization, spectral analysis (alpha, beta, theta, delta bands), event-related potentials, and connectivity mapping. Artifact detection and removal tools.",
    interpretation: "Band power ratios indicate brain states. Alpha dominance suggests relaxation, beta indicates focus. Abnormal patterns flagged for review. Not diagnostic without clinical correlation."
  },
  neuroSpeech: {
    title: "Speech Analysis",
    description: "Analyze speech patterns for cognitive and emotional indicators. Detect changes in speech rate, fluency, prosody, and semantic content.",
    details: "Speech analysis: transcription, prosodic feature extraction, pause patterns, word-finding difficulty detection, and sentiment analysis. Useful for depression, dementia, and anxiety screening.",
    interpretation: "Speech markers: fluency score, pause ratio, emotional valence. Changes from baseline more meaningful than single assessments. Correlate with cognitive testing results."
  },
  neuroHistory: {
    title: "Assessment History",
    description: "View complete history of neuropsychiatric assessments. Track cognitive trajectories, mood patterns, and treatment response over time.",
    details: "History includes all assessments, interventions, medications, and outcomes. Timeline visualization, comparative analysis, and trend reporting. Export for clinical sharing.",
    interpretation: "Trend lines show improvement (green), stability (yellow), or decline (red). Treatment markers help identify intervention effectiveness. Seasonal patterns may indicate cyclical conditions."
  },
  neuroLLM: {
    title: "LLM Interpretation",
    description: "Generate natural language neuropsychiatric reports using LLM technology. Clinical summaries, patient education, and treatment recommendations.",
    details: "LLM interpretation: assessment synthesis, clinical correlation, DSM-5 mapping, treatment suggestions, and prognosis estimation. Customizable for clinician vs patient audiences.",
    interpretation: "Report confidence indicates AI certainty. Clinical accuracy validated against specialist reviews. Recommendations are suggestions requiring clinical judgment."
  },

  // AI Genomics Tabs
  genomicsDashboard: {
    title: "Genomics Dashboard",
    description: "Overview of your genomic profile including ancestry composition, trait predictions, health risk assessments, and pharmacogenomic insights.",
    details: "Dashboard shows: ancestry breakdown, carrier status for common conditions, polygenic risk scores for major diseases, and drug metabolism predictions. Based on uploaded genetic data.",
    interpretation: "Risk scores are relative to population average. Higher percentile = higher relative risk. Carrier status indicates potential to pass genetic variants. Pharmacogenomics guides medication selection."
  },
  genomicsIngestion: {
    title: "Genomic Data Ingestion",
    description: "Upload and process genetic data from various sources: 23andMe, Ancestry DNA, whole genome sequencing, or clinical genetic tests.",
    details: "Supported formats: VCF, 23andMe raw data, Ancestry DNA, Illumina arrays, and clinical genetic reports. Quality control, variant calling, and annotation automated.",
    interpretation: "Processing status: Uploaded → Validated → Annotated → Analyzed. Quality metrics show data completeness. Coverage depth indicates sequencing reliability."
  },
  genomicsMultiDisease: {
    title: "Multi-Disease Risk Prediction",
    description: "Comprehensive genetic risk assessment across multiple disease categories: cardiovascular, cancer, metabolic, neurological, and autoimmune conditions.",
    details: "Multi-disease module: polygenic risk scores for 20+ conditions, gene-environment interactions, family history integration, and actionable recommendations.",
    interpretation: "Risk categories: Low (<25th percentile), Average (25-75th), Elevated (75-90th), High (>90th). Actionable risks have modifiable factors. Non-actionable risks inform surveillance strategies."
  },
  genomicsViral: {
    title: "Viral Susceptibility Analysis",
    description: "Assess genetic factors influencing susceptibility to viral infections including COVID-19, influenza, and other respiratory viruses.",
    details: "Viral susceptibility: ACE2 variants, interferon pathway genes, HLA types, and immune response markers. Risk scores for severe outcomes and vaccine response prediction.",
    interpretation: "Susceptibility scores indicate relative risk vs population. Higher scores suggest increased vigilance. Vaccine response prediction guides immunization strategies."
  },
  genomicsPathogen: {
    title: "Pathogen Resistance",
    description: "Analyze genetic factors affecting resistance or susceptibility to bacterial and fungal infections. Includes antibiotic response genetics.",
    details: "Pathogen module: immune system gene variants, antibiotic metabolism (CYP450 panel), and infection susceptibility markers. Useful for personalized antibiotic selection.",
    interpretation: "Resistance markers indicate natural immunity factors. Metabolizer status: poor, intermediate, extensive, ultra-rapid. Guides antibiotic dosing and selection."
  },
  genomicsEnvironmental: {
    title: "Environmental Sensitivity",
    description: "Assess genetic sensitivity to environmental factors: pollutants, allergens, toxins, UV radiation, and chemical exposures.",
    details: "Environmental genes: detoxification pathways (GST, NAT), oxidative stress response, chemical sensitivity markers, and UV damage repair variants.",
    interpretation: "Sensitivity scores guide exposure recommendations. High sensitivity suggests increased protective measures. Detoxification capacity affects supplement and medication metabolism."
  },
  genomicsPopulation: {
    title: "Population Genomics",
    description: "Analyze your genetic data in context of population genetics: ancestry, rare variants, and allele frequencies compared to global populations.",
    details: "Population analysis: ancestry deconvolution, admixture proportions, rare variant identification, and population-specific risk adjustment.",
    interpretation: "Ancestry percentages show genetic heritage. Rare variants flagged for clinical significance. Population-adjusted risk scores account for ancestry-specific baselines."
  },
  genomicsLLM: {
    title: "LLM Genomic Interpretation",
    description: "Generate comprehensive genetic reports using LLM technology. Patient-friendly explanations, clinical summaries, and counseling guides.",
    details: "LLM interpretation: variant significance explanations, risk communication, lifestyle recommendations, and family planning implications. Multilingual support available.",
    interpretation: "Report clarity optimized for patient understanding. Clinical accuracy validated against genetic counselor standards. Recommendations align with ACMG guidelines."
  },

  // AI Cancer Intelligence Tabs
  cancerRisk: {
    title: "Cancer Risk Analysis",
    description: "Comprehensive cancer risk assessment combining genetic, lifestyle, and biomarker data. Multi-organ risk stratification with personalized screening recommendations.",
    details: "Risk analysis: hereditary cancer syndromes, polygenic risk scores by cancer type, lifestyle factor integration, and biomarker trends. Screening schedule optimization.",
    interpretation: "Risk levels: Population average, Moderately elevated (1.5-2x), High (2-5x), Very high (>5x). Screening recommendations follow NCCN guidelines adjusted for individual risk."
  },
  cancerOrgans: {
    title: "Organ System Stratification",
    description: "Site-specific cancer risk assessment for major organ systems: breast, colon, lung, prostate, pancreas, and others. Detailed risk breakdowns by location.",
    details: "Organ-specific analysis: site-specific genetic markers, screening test recommendations, symptom awareness guides, and early detection protocols per cancer type.",
    interpretation: "Color-coded risk by organ: green (average), yellow (elevated), orange (high), red (very high). Click organs for detailed breakdowns and screening schedules."
  },
  cancerImaging: {
    title: "Cancer Imaging Analysis",
    description: "AI-powered analysis of medical imaging for cancer detection. Upload CT, MRI, mammography, or other imaging for AI-assisted interpretation.",
    details: "Imaging AI: lesion detection, characterization, BI-RADS/LI-RADS scoring, change tracking, and radiologist decision support. Trained on multi-institutional datasets.",
    interpretation: "Detection confidence indicates AI certainty. Category scores follow standardized reporting. AI findings are preliminary—radiologist review required for diagnosis."
  },
  cancerCareLink: {
    title: "CareLink Integration",
    description: "Connect with cancer care specialists, clinical trials, and support resources. Coordinate care across oncology teams and access personalized resources.",
    details: "CareLink features: oncologist matching, clinical trial eligibility screening, support group connections, and palliative care resources. HIPAA-compliant care coordination.",
    interpretation: "Match scores indicate provider-patient fit. Trial eligibility based on profile criteria. Support resources tailored to cancer type and stage."
  },
  cancerFormulae: {
    title: "Proprietary Risk Formulae",
    description: "Advanced proprietary algorithms for cancer risk calculation. Combines multiple data modalities using validated, patented methodologies.",
    details: "Proprietary formulae: multi-omic integration, temporal risk modeling, treatment response prediction, and survival analysis. Validated against large cohort studies.",
    interpretation: "Formula outputs include confidence intervals. Model performance metrics shown. Proprietary scores complement standard risk tools."
  },
  cancerTrends: {
    title: "Cancer Trends & Insights",
    description: "Track cancer biomarkers and risk indicators over time. Identify trends, detect early changes, and monitor treatment response.",
    details: "Trend analysis: biomarker trajectory modeling, change point detection, treatment response curves, and recurrence risk monitoring. Longitudinal data visualization.",
    interpretation: "Trend direction: improving (green), stable (yellow), worsening (red). Change velocity indicates rate of progression. Treatment markers show intervention timing."
  },
  cancerPathology: {
    title: "Cancer Pathology Workflow",
    description: "Digital pathology workflow for cancer diagnosis. Upload pathology images for AI-assisted analysis and second opinion support.",
    details: "Pathology AI: tissue segmentation, cell counting, grade prediction, marker quantification, and diagnostic classification. Supports H&E and IHC stains.",
    interpretation: "AI annotations highlight regions of interest. Grade predictions with confidence scores. Quantitative marker results support treatment decisions. Pathologist confirmation required."
  },
  cancerLLM: {
    title: "LLM Interpretation & ML Tuning",
    description: "Generate cancer-specific clinical reports and fine-tune ML models for oncology applications. Patient communication and clinical documentation.",
    details: "Cancer LLM: treatment option explanations, prognosis communication, clinical trial summaries, and survivorship guidance. ML tuning for institution-specific populations.",
    interpretation: "Report empathy scores indicate patient-centeredness. Clinical accuracy validated against oncology standards. ML performance tracked across cancer types."
  },

  // AI Wound Management Tabs
  woundPatients: {
    title: "Wound Patients",
    description: "Manage patients with active wounds. View patient registry, wound inventories, and care assignments. Track healing progress across your patient panel.",
    details: "Patient list shows: active wounds per patient, healing status, risk levels, and care team assignments. Filter by wound type, severity, or progress. Quick access to individual wound assessments.",
    interpretation: "Patient status: Healing (green), Stalled (yellow), Worsening (red). Priority badges indicate attention needed. Click patients for detailed wound inventory."
  },
  woundSessions: {
    title: "Assessment Sessions",
    description: "View recent wound assessment sessions. Track measurement history, AI analysis results, and healing trajectories over time.",
    details: "Session records: capture date, wound measurements, tissue composition, infection indicators, and AI-generated healing predictions. Compare sessions to track progress.",
    interpretation: "Session quality scores indicate measurement reliability. Healing velocity shows progress rate. Trend arrows indicate improvement, stability, or decline."
  },

  // AI Respiratory Dynamics Tabs
  respDashboard: {
    title: "Respiratory Dashboard",
    description: "Overview of respiratory health metrics, patient panels, and recent analysis sessions. Monitor breathing patterns, lung function indicators, and respiratory events.",
    details: "Dashboard aggregates: patient respiratory profiles, recent recordings, quality scores, and alert summary. Quick stats show session volumes and patient outcomes.",
    interpretation: "Respiratory health scores summarize lung function. Alert counts indicate patients needing attention. Trend charts show population-level patterns."
  },
  respCapture: {
    title: "Respiratory Capture",
    description: "Record and analyze breathing patterns using your device's camera and microphone. FRDE™ engine extracts respiratory rate, depth, and pattern abnormalities.",
    details: "Capture workflow: patient positioning, environmental checks, 30-60 second recording, real-time quality feedback, and automated analysis. Supports cough detection and breath sound analysis.",
    interpretation: "Quality indicators: green (excellent), yellow (acceptable), red (rescan needed). Respiratory rate, pattern regularity, and detected abnormalities shown post-capture."
  },
  respPatients: {
    title: "Patient Registry",
    description: "Manage respiratory patients with chronic conditions like COPD, asthma, or sleep apnea. Track longitudinal respiratory health and medication compliance.",
    details: "Patient profiles: respiratory conditions, medication regimens, baseline spirometry, exacerbation history, and care plans. Assign recording schedules and alert thresholds.",
    interpretation: "Patient status: Stable (green), Monitoring (yellow), Intervention Needed (red). Compliance rates track scheduled vs completed recordings."
  },
  respSessions: {
    title: "Session History",
    description: "Review historical respiratory recording sessions. Compare patterns over time, identify triggers, and track intervention effectiveness.",
    details: "Session archive: recording dates, quality scores, detected patterns, and AI interpretations. Timeline view shows respiratory health trajectory. Export for clinical sharing.",
    interpretation: "Pattern changes over time indicate disease progression or improvement. Trigger identification helps lifestyle modification. Treatment response visible in post-intervention sessions."
  },
  respGuide: {
    title: "How-To Recording Guide",
    description: "Learn best practices for respiratory recordings. Proper positioning, environmental setup, and technique guidance for optimal capture quality.",
    details: "Guide covers: device positioning (30-50cm from chest), lighting requirements, noise minimization, breathing instructions, and common mistakes to avoid.",
    interpretation: "Following guidelines improves capture quality. Good recordings enable accurate AI analysis. Quality scores reflect technique compliance."
  },

  // AI Biomarkers Validation Tabs
  aibvmWorkflow: {
    title: "Validation Workflow",
    description: "9-node validation workflow for clinical biomarker validation studies. Track participant onboarding, measurements, lab linkage, and data quality through complete validation pipeline.",
    details: "Workflow nodes: Participant Onboarding → Measurement → B&V Validations → Lab Linkage → AI Training → Data Logging → Cloud Sync → Dashboard → Admin Alerts. Each node has quality checkpoints.",
    interpretation: "Node status: completed (green), in-progress (blue), pending (gray), error (red). Progress percentage shows validation study completion. Click nodes for detailed status."
  },
  aibvmAITraining: {
    title: "AI Training Monitor",
    description: "Monitor real-time AI model training triggered by validation data ingestion. Track ML accuracy improvements and LLM interpretation quality.",
    details: "Training dashboard: model accuracy metrics, training loss curves, validation performance, and deployment status. Triggered automatically when new validation data is added.",
    interpretation: "Accuracy trends show model improvement. Loss convergence indicates training stability. Validation vs training gap detects overfitting. Deploy when validation targets met."
  },
  aibvmGCP: {
    title: "GCP Compliance",
    description: "Good Clinical Practice compliance dashboard for validation studies. Track protocol adherence, documentation completeness, and regulatory requirements.",
    details: "GCP checklist: informed consent status, protocol deviations, adverse event reporting, data integrity checks, and audit trail completeness. FDA/EMA alignment indicators.",
    interpretation: "Compliance score: >90% (green), 70-90% (yellow), <70% (red). Outstanding items listed with priority. Audit readiness indicator shows inspection preparedness."
  },
  aibvmConsent: {
    title: "Consent Management",
    description: "Manage participant informed consent for biomarker validation studies. Track consent status, versions, and withdrawal requests.",
    details: "Consent tracking: consent date, version signed, optional permissions (data sharing, future research), withdrawal requests, and re-consent requirements.",
    interpretation: "Consent status: Active (green), Pending (yellow), Withdrawn (red), Expired (gray). Version tracking ensures current consent on file."
  },

  // TwinSphere Tabs
  twinOverview: {
    title: "TwinSphere™ Overview",
    description: "Your personal digital twin providing holistic physiological modeling across 10 organ systems. View your Stability Index, health state vector, and AI-generated insights.",
    details: "TwinSphere integrates: VitalFusion vitals, biomarkers, cognitive assessments, wearable data, clinical records, and genomics. Creates personalized physiological model unique to you.",
    interpretation: "Stability Index (0-100): >80 excellent health, 60-80 good, 40-60 fair, <40 needs attention. Organ system scores identify specific areas for focus."
  },
  twinPhysiology: {
    title: "Physiology State Vector",
    description: "Multi-dimensional representation of your physiological state across cardiovascular, respiratory, metabolic, neurological, and other organ systems.",
    details: "State vector components: 10 organ system scores from 0-100, based on weighted biomarker combinations. Deviations from your personal baseline highlighted.",
    interpretation: "System scores: Green (>80), Yellow (60-80), Orange (40-60), Red (<40). Baseline deviation shows change from your personal normal. Click systems for detailed biomarker breakdown."
  },
  twinRiskPredictions: {
    title: "Risk Predictions",
    description: "Multi-horizon health risk forecasts at 6-hour, 12-hour, 24-hour, 48-hour, and 7-day windows. AI predicts potential health events based on your digital twin state.",
    details: "Prediction model: combines current physiology state, historical patterns, and temporal dynamics. Forecasts hospitalization risk, deterioration probability, and specific event likelihoods.",
    interpretation: "Risk levels per horizon: Low (<10%), Moderate (10-30%), High (30-60%), Critical (>60%). Confidence intervals show prediction uncertainty. Contributing factors explain risk drivers."
  },
  twinCausalGraph: {
    title: "Causal Inference Graph",
    description: "Interactive causal graph showing relationships between your biomarkers and health outcomes. Understand how changes in one parameter affect others.",
    details: "Causal graph: nodes are biomarkers/outcomes, edges show causal relationships with strength. Intervention simulation shows downstream effects of hypothetical changes.",
    interpretation: "Edge thickness indicates causal strength. Click nodes to see upstream causes and downstream effects. Intervention simulator predicts outcomes of lifestyle/treatment changes."
  },
  twinSimulations: {
    title: "What-If Simulations",
    description: "Run hypothetical scenarios to see how lifestyle changes, medications, or interventions might affect your health outcomes. Clinician-only feature for treatment planning.",
    details: "Simulation options: medication changes, lifestyle modifications (diet, exercise, sleep), procedure outcomes, and disease progression under various interventions.",
    interpretation: "Simulation results show projected outcomes with confidence intervals. Compare scenarios side-by-side. Optimal paths highlighted based on your goals. Discuss results with your clinician."
  },
  twinAIReports: {
    title: "AI Health Reports",
    description: "LLM-generated comprehensive health reports from your digital twin. Patient-friendly summaries and detailed clinical reports for healthcare providers.",
    details: "Report types: daily summary, weekly trends, monthly comprehensive, and clinical consultation prep. Adjustable detail level for patient vs provider audiences.",
    interpretation: "Report sections: executive summary, key findings, trend analysis, risk alerts, and recommendations. Confidence indicators show AI certainty. Export as PDF for sharing."
  }
};
