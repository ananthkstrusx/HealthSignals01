/**
 * QA Twin™ NLP Slot Filler
 * 
 * NLP is allowed ONLY to:
 * - Populate known slots with platform vocabulary
 * - Select from pre-approved values
 * - Parameterize thresholds
 * 
 * NLP must NOT:
 * - Invent new modules
 * - Invent new parameters
 * - Infer medical conclusions
 * - Create ambiguous conditions
 */

import { 
  TestIntentCard, 
  NLPParseResult, 
  UnknownTerm,
  ModuleTarget,
  TestSeverity
} from '@/types/qaTwinTypes';
import {
  KNOWN_MODULES,
  KNOWN_PARAMETERS,
  KNOWN_ACTIONS,
  KNOWN_SEVERITIES,
  KNOWN_ENVIRONMENTS,
  MODULE_KEYWORDS,
  PARAMETER_KEYWORDS,
  ACTION_KEYWORDS,
  SEVERITY_KEYWORDS,
  isKnownModule,
  isKnownParameter,
  isKnownAction,
  isKnownSeverity,
  findClosestMatches,
  resolveToKnownModule,
  resolveToKnownSeverity,
  MODULE_ID_MAP
} from '@/constants/qaTwinVocabulary';

interface ExtractedSlots {
  modules: string[];
  parameters: string[];
  actions: string[];
  thresholds: { parameter: string; value: number; operator: string }[];
  severity: string | null;
  environment: string | null;
  conditions: string[];
  expectations: string[];
  forbidden: string[];
}

/**
 * Parse NLP input into Test Intent Card slots
 * Returns unknown terms for clarification if vocabulary is not locked
 */
export function parseNLPToSlots(nlpInput: string): NLPParseResult {
  const input = nlpInput.toLowerCase().trim();
  const words = input.split(/\s+/);
  
  // Extract all slots
  const extracted = extractSlots(input);
  
  // Detect unknown terms
  const unknownTerms = detectUnknownTerms(input, words);
  
  // Build partial Test Intent Card
  const partialCard = buildPartialCard(extracted, nlpInput);
  
  // Determine missing fields
  const missingFields = determineMissingFields(partialCard);
  
  // Generate suggestions for unknown terms
  const suggestedMatches = generateSuggestions(unknownTerms);
  
  // Validation errors
  const validationErrors: string[] = [];
  
  if (unknownTerms.length > 0) {
    validationErrors.push(`Unknown terms detected: ${unknownTerms.map(t => t.term).join(', ')}`);
  }
  
  if (missingFields.length > 0) {
    validationErrors.push(`Missing required fields: ${missingFields.join(', ')}`);
  }
  
  return {
    success: missingFields.length === 0 && unknownTerms.length === 0,
    partialCard,
    unknownTerms,
    suggestedMatches,
    missingFields,
    validationErrors
  };
}

/**
 * Extract all slots from NLP input
 */
function extractSlots(input: string): ExtractedSlots {
  const modules: string[] = [];
  const parameters: string[] = [];
  const actions: string[] = [];
  const thresholds: { parameter: string; value: number; operator: string }[] = [];
  const conditions: string[] = [];
  const expectations: string[] = [];
  const forbidden: string[] = [];
  
  // Extract modules
  for (const [module, keywords] of Object.entries(MODULE_KEYWORDS)) {
    if (keywords.some(kw => input.includes(kw))) {
      modules.push(module);
    }
  }
  
  // Extract parameters
  for (const [param, keywords] of Object.entries(PARAMETER_KEYWORDS)) {
    if (keywords.some(kw => input.includes(kw))) {
      parameters.push(param);
    }
  }
  
  // Also check direct parameter names
  for (const param of KNOWN_PARAMETERS) {
    if (input.includes(param.toLowerCase()) && !parameters.includes(param)) {
      parameters.push(param);
    }
  }
  
  // Extract actions
  for (const [action, keywords] of Object.entries(ACTION_KEYWORDS)) {
    if (keywords.some(kw => input.includes(kw))) {
      actions.push(action);
    }
  }
  
  // Extract thresholds (e.g., "confidence above 85%", "HR > 100")
  const thresholdPatterns = [
    /(\w+)\s+(?:above|over|greater than|>)\s*(\d+(?:\.\d+)?)\s*%?/gi,
    /(\w+)\s+(?:below|under|less than|<)\s*(\d+(?:\.\d+)?)\s*%?/gi,
    /confidence\s*(?:score)?\s*(?:of|at|above|>|>=)?\s*(\d+(?:\.\d+)?)\s*%?/gi
  ];
  
  for (const pattern of thresholdPatterns) {
    const matches = input.matchAll(pattern);
    for (const match of matches) {
      // Try to resolve parameter or default to Confidence Score
      const paramTerm = match[1] || 'confidence';
      let param = 'Confidence Score';
      for (const [p, keywords] of Object.entries(PARAMETER_KEYWORDS)) {
        if (keywords.some(k => paramTerm.toLowerCase().includes(k))) {
          param = p;
          break;
        }
      }
      const value = parseFloat(match[2] || match[1]);
      const operator = input.includes('below') || input.includes('less') || input.includes('<') ? '<' : '>';
      
      if (!isNaN(value)) {
        thresholds.push({ 
          parameter: param, 
          value: value > 1 ? value / 100 : value, // Normalize percentages
          operator 
        });
      }
    }
  }
  
  // Extract severity
  let severity: string | null = null;
  for (const [sev, keywords] of Object.entries(SEVERITY_KEYWORDS)) {
    if (keywords.some(kw => input.includes(kw))) {
      severity = sev;
      break;
    }
  }
  
  // Extract environment
  let environment: string | null = null;
  if (input.includes('dev') || input.includes('development')) environment = 'DEV';
  else if (input.includes('staging') || input.includes('stage')) environment = 'Staging';
  else if (input.includes('production') || input.includes('prod')) environment = 'Production';
  
  // Extract conditions (WHEN)
  const conditionPatterns = [
    /when\s+(.+?)(?:\.|,|then|$)/gi,
    /if\s+(.+?)(?:\.|,|then|$)/gi,
    /trigger(?:ed)?\s+(?:by|when)\s+(.+?)(?:\.|,|$)/gi
  ];
  
  for (const pattern of conditionPatterns) {
    const matches = input.matchAll(pattern);
    for (const match of matches) {
      if (match[1] && match[1].trim().length > 3) {
        conditions.push(match[1].trim());
      }
    }
  }
  
  // Extract expectations (EXPECTED)
  const expectPatterns = [
    /(?:should|must|expected to|verify that)\s+(.+?)(?:\.|,|$)/gi,
    /expect(?:ed)?\s+(.+?)(?:\.|,|$)/gi
  ];
  
  for (const pattern of expectPatterns) {
    const matches = input.matchAll(pattern);
    for (const match of matches) {
      if (match[1] && match[1].trim().length > 3) {
        expectations.push(match[1].trim());
      }
    }
  }
  
  // Extract forbidden behaviors
  const forbiddenPatterns = [
    /(?:must not|should not|cannot|never|forbidden|prohibited)\s+(.+?)(?:\.|,|$)/gi,
    /(?:no|prevent|block)\s+(.+?)(?:\.|,|$)/gi
  ];
  
  for (const pattern of forbiddenPatterns) {
    const matches = input.matchAll(pattern);
    for (const match of matches) {
      if (match[1] && match[1].trim().length > 3) {
        forbidden.push(match[1].trim());
      }
    }
  }
  
  return {
    modules,
    parameters,
    actions,
    thresholds,
    severity,
    environment,
    conditions,
    expectations,
    forbidden
  };
}

/**
 * Detect unknown terms that are not in vocabulary
 */
function detectUnknownTerms(input: string, words: string[]): UnknownTerm[] {
  const unknownTerms: UnknownTerm[] = [];
  
  // Check for potential module references that aren't known
  const modulePatterns = [
    /(?:test|check|verify|validate)\s+(?:the\s+)?(\w+(?:\s+\w+)?)\s+(?:module|system|service|engine)/gi,
    /(\w+(?:\s+\w+)?)\s+(?:module|system|service|engine)/gi
  ];
  
  for (const pattern of modulePatterns) {
    const matches = input.matchAll(pattern);
    for (const match of matches) {
      const potentialModule = match[1].trim();
      if (!isKnownModule(potentialModule) && potentialModule.length > 2) {
        const suggestions = findClosestMatches(potentialModule, KNOWN_MODULES);
        unknownTerms.push({
          term: potentialModule,
          category: 'module',
          context: match[0],
          suggestions
        });
      }
    }
  }
  
  // Check for potential parameter references that aren't known
  const paramPatterns = [
    /(?:measure|check|validate|verify)\s+(?:the\s+)?(\w+(?:\s+\w+)?)/gi
  ];
  
  for (const pattern of paramPatterns) {
    const matches = input.matchAll(pattern);
    for (const match of matches) {
      const potentialParam = match[1].trim();
      if (!isKnownParameter(potentialParam) && 
          !isKnownModule(potentialParam) && 
          !isKnownAction(potentialParam) &&
          potentialParam.length > 2) {
        const suggestions = findClosestMatches(potentialParam, KNOWN_PARAMETERS);
        if (suggestions.length > 0) {
          unknownTerms.push({
            term: potentialParam,
            category: 'parameter',
            context: match[0],
            suggestions
          });
        }
      }
    }
  }
  
  return unknownTerms;
}

/**
 * Build partial Test Intent Card from extracted slots
 */
function buildPartialCard(extracted: ExtractedSlots, originalInput: string): Partial<TestIntentCard> {
  const card: Partial<TestIntentCard> = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    status: 'incomplete',
    missingFields: []
  };
  
  // WHAT: Build from modules and actions
  if (extracted.modules.length > 0) {
    const moduleStr = extracted.modules.join(', ');
    const actionStr = extracted.actions.length > 0 ? ` - ${extracted.actions.join(', ')}` : '';
    const paramStr = extracted.parameters.length > 0 ? ` (${extracted.parameters.join(', ')})` : '';
    card.what = `${moduleStr}${actionStr}${paramStr}`;
  }
  
  // WHEN: Trigger conditions
  if (extracted.conditions.length > 0) {
    card.when = extracted.conditions;
  } else if (extracted.thresholds.length > 0) {
    card.when = extracted.thresholds.map(t => `${t.parameter} ${t.operator} ${t.value * 100}%`);
  }
  
  // WHERE: Module and environment
  if (extracted.modules.length > 0) {
    const primaryModule = extracted.modules[0];
    card.where = {
      moduleId: MODULE_ID_MAP[primaryModule] || primaryModule.toLowerCase().replace(/\s+/g, '-'),
      moduleName: primaryModule,
      environment: (extracted.environment || 'DEV') as 'DEV' | 'Staging' | 'Production'
    };
  }
  
  // EXPECTED: Expected behavior
  if (extracted.expectations.length > 0) {
    card.expected = extracted.expectations.join('; ');
  } else if (extracted.thresholds.length > 0) {
    card.expected = extracted.thresholds
      .map(t => `${t.parameter} meets threshold (${t.operator} ${t.value * 100}%)`)
      .join('; ');
  }
  
  // FORBIDDEN: Behaviors that must not occur
  if (extracted.forbidden.length > 0) {
    card.forbidden = extracted.forbidden;
  }
  
  // CONFIDENCE: Default or extracted
  if (extracted.thresholds.some(t => t.parameter === 'Confidence Score')) {
    card.confidence = extracted.thresholds.find(t => t.parameter === 'Confidence Score')!.value;
  }
  
  // SEVERITY
  if (extracted.severity) {
    card.severity = extracted.severity as TestSeverity;
  }
  
  return card;
}

/**
 * Determine which required fields are missing
 */
function determineMissingFields(card: Partial<TestIntentCard>): string[] {
  const required = ['what', 'when', 'where', 'expected', 'forbidden', 'confidence', 'severity'];
  const missing: string[] = [];
  
  if (!card.what || card.what.trim().length === 0) missing.push('WHAT (target module/feature)');
  if (!card.when || card.when.length === 0) missing.push('WHEN (trigger conditions)');
  if (!card.where) missing.push('WHERE (module and environment)');
  if (!card.expected || card.expected.trim().length === 0) missing.push('EXPECTED (correct behavior)');
  if (!card.forbidden || card.forbidden.length === 0) missing.push('FORBIDDEN (prohibited behavior)');
  if (card.confidence === undefined) missing.push('CONFIDENCE (minimum threshold)');
  if (!card.severity) missing.push('SEVERITY (failure impact)');
  
  return missing;
}

/**
 * Generate suggestions for unknown terms
 */
function generateSuggestions(unknownTerms: UnknownTerm[]): Record<string, string[]> {
  const suggestions: Record<string, string[]> = {};
  
  for (const term of unknownTerms) {
    switch (term.category) {
      case 'module':
        suggestions[term.term] = findClosestMatches(term.term, KNOWN_MODULES);
        break;
      case 'parameter':
        suggestions[term.term] = findClosestMatches(term.term, KNOWN_PARAMETERS);
        break;
      case 'action':
        suggestions[term.term] = findClosestMatches(term.term, KNOWN_ACTIONS);
        break;
      case 'severity':
        suggestions[term.term] = findClosestMatches(term.term, KNOWN_SEVERITIES);
        break;
      default:
        // Try all vocabularies
        const allSuggestions = [
          ...findClosestMatches(term.term, KNOWN_MODULES, 2),
          ...findClosestMatches(term.term, KNOWN_PARAMETERS, 2),
          ...findClosestMatches(term.term, KNOWN_ACTIONS, 2)
        ];
        if (allSuggestions.length > 0) {
          suggestions[term.term] = allSuggestions.slice(0, 3);
        }
    }
  }
  
  return suggestions;
}

/**
 * Complete a partial Test Intent Card with user-provided values
 */
export function completeTestIntentCard(
  partialCard: Partial<TestIntentCard>,
  userInputs: {
    what?: string;
    when?: string[];
    where?: ModuleTarget;
    expected?: string;
    forbidden?: string[];
    confidence?: number;
    severity?: TestSeverity;
  }
): TestIntentCard {
  const card: TestIntentCard = {
    id: partialCard.id || crypto.randomUUID(),
    what: userInputs.what || partialCard.what || '',
    when: userInputs.when || partialCard.when || [],
    where: userInputs.where || partialCard.where || { moduleId: '', moduleName: '', environment: 'DEV' },
    expected: userInputs.expected || partialCard.expected || '',
    forbidden: userInputs.forbidden || partialCard.forbidden || [],
    confidence: userInputs.confidence ?? partialCard.confidence ?? 0.85,
    severity: userInputs.severity || partialCard.severity || 'Medium',
    createdAt: partialCard.createdAt || new Date().toISOString(),
    isComplete: false,
    missingFields: [],
    status: 'incomplete'
  };
  
  // Validate completeness
  card.missingFields = determineMissingFields(card);
  card.isComplete = card.missingFields.length === 0;
  card.status = card.isComplete ? 'pending_confirmation' : 'incomplete';
  
  return card;
}

/**
 * Validate that all fields use known vocabulary
 */
export function validateVocabulary(card: TestIntentCard): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  
  // Validate module
  if (card.where && !isKnownModule(card.where.moduleName)) {
    const suggestions = findClosestMatches(card.where.moduleName, KNOWN_MODULES);
    errors.push(`Unknown module "${card.where.moduleName}". Did you mean: ${suggestions.join(', ')}?`);
  }
  
  // Validate severity
  if (card.severity && !isKnownSeverity(card.severity)) {
    errors.push(`Unknown severity "${card.severity}". Valid options: ${KNOWN_SEVERITIES.join(', ')}`);
  }
  
  // Validate environment
  if (card.where && !KNOWN_ENVIRONMENTS.includes(card.where.environment)) {
    errors.push(`Unknown environment "${card.where.environment}". Valid options: ${KNOWN_ENVIRONMENTS.join(', ')}`);
  }
  
  return { valid: errors.length === 0, errors };
}
