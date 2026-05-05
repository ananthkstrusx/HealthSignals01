/**
 * QA Twin™ Clarification Engine
 * 
 * If NLP input is incomplete, respond with structured questions.
 * Do NOT guess missing values.
 */

import { 
  TestIntentCard, 
  ClarificationQuestion,
  TestSeverity,
  ModuleTarget
} from '@/types/qaTwinTypes';
import {
  KNOWN_MODULES,
  KNOWN_SEVERITIES,
  KNOWN_ENVIRONMENTS,
  KNOWN_PARAMETERS,
  MODULE_ID_MAP
} from '@/constants/qaTwinVocabulary';

export interface ClarificationResult {
  needsClarification: boolean;
  questions: ClarificationQuestion[];
  message: string;
}

/**
 * Generate clarification questions for incomplete Test Intent Card
 */
export function generateClarifications(
  partialCard: Partial<TestIntentCard>,
  missingFields: string[]
): ClarificationResult {
  const questions: ClarificationQuestion[] = [];
  
  for (const field of missingFields) {
    const question = generateQuestionForField(field, partialCard);
    if (question) {
      questions.push(question);
    }
  }
  
  // Build clarification message
  const message = questions.length > 0
    ? `I can run this test, but I need:\n${questions.map(q => `• ${q.question}`).join('\n')}`
    : '';
  
  return {
    needsClarification: questions.length > 0,
    questions,
    message
  };
}

/**
 * Generate a specific question for a missing field
 */
function generateQuestionForField(
  field: string, 
  partialCard: Partial<TestIntentCard>
): ClarificationQuestion | null {
  const fieldLower = field.toLowerCase();
  
  if (fieldLower.includes('what')) {
    return {
      field: 'what',
      question: 'What module, feature, or logic should be tested?',
      options: [...KNOWN_MODULES],
      required: true,
      inputType: 'select'
    };
  }
  
  if (fieldLower.includes('when')) {
    return {
      field: 'when',
      question: 'What trigger conditions should activate this test?',
      options: [
        'Parameter exceeds threshold',
        'User performs action',
        'System event occurs',
        'Scheduled time reached',
        'API endpoint called',
        'Data changes detected'
      ],
      required: true,
      inputType: 'multiselect'
    };
  }
  
  if (fieldLower.includes('where')) {
    return {
      field: 'where',
      question: 'Which environment should this test run in?',
      options: [...KNOWN_ENVIRONMENTS],
      required: true,
      inputType: 'select'
    };
  }
  
  if (fieldLower.includes('expected')) {
    return {
      field: 'expected',
      question: 'What is the expected correct behavior?',
      options: [
        'Operation completes successfully',
        'Alert is triggered',
        'Data is saved correctly',
        'Access is granted/denied appropriately',
        'AI confidence meets threshold',
        'No errors occur'
      ],
      required: true,
      inputType: 'text'
    };
  }
  
  if (fieldLower.includes('forbidden')) {
    return {
      field: 'forbidden',
      question: 'What behavior must NOT occur?',
      options: [
        'Unauthorized data access',
        'False positive alerts',
        'Data corruption',
        'System crash',
        'PHI exposure',
        'Cross-tenant data leak'
      ],
      required: true,
      inputType: 'multiselect'
    };
  }
  
  if (fieldLower.includes('confidence')) {
    return {
      field: 'confidence',
      question: 'What is the minimum acceptable AI confidence threshold? (0.0 - 1.0)',
      options: ['0.70', '0.75', '0.80', '0.85', '0.90', '0.95'],
      required: true,
      inputType: 'select'
    };
  }
  
  if (fieldLower.includes('severity')) {
    return {
      field: 'severity',
      question: 'What is the severity if this test fails?',
      options: [...KNOWN_SEVERITIES],
      required: true,
      inputType: 'select'
    };
  }
  
  return null;
}

/**
 * Apply user answers to complete the Test Intent Card
 */
export function applyAnswers(
  partialCard: Partial<TestIntentCard>,
  answers: Record<string, string | string[] | number>
): TestIntentCard {
  const updatedCard: Partial<TestIntentCard> = { ...partialCard };
  
  for (const [field, value] of Object.entries(answers)) {
    switch (field) {
      case 'what':
        updatedCard.what = String(value);
        break;
        
      case 'when':
        updatedCard.when = Array.isArray(value) ? value : [String(value)];
        break;
        
      case 'where':
        if (typeof value === 'string') {
          // Could be module name or environment
          if (KNOWN_MODULES.includes(value as any)) {
            updatedCard.where = {
              moduleId: MODULE_ID_MAP[value] || value.toLowerCase().replace(/\s+/g, '-'),
              moduleName: value,
              environment: updatedCard.where?.environment || 'DEV'
            };
          } else if (KNOWN_ENVIRONMENTS.includes(value as any)) {
            updatedCard.where = {
              moduleId: updatedCard.where?.moduleId || '',
              moduleName: updatedCard.where?.moduleName || '',
              environment: value as 'DEV' | 'Staging' | 'Production'
            };
          }
        }
        break;
        
      case 'expected':
        updatedCard.expected = String(value);
        break;
        
      case 'forbidden':
        updatedCard.forbidden = Array.isArray(value) ? value : [String(value)];
        break;
        
      case 'confidence':
        const confValue = typeof value === 'number' ? value : parseFloat(String(value));
        updatedCard.confidence = isNaN(confValue) ? 0.85 : confValue;
        break;
        
      case 'severity':
        if (KNOWN_SEVERITIES.includes(value as any)) {
          updatedCard.severity = value as TestSeverity;
        }
        break;
    }
  }
  
  // Recalculate completeness
  const missingFields = calculateMissingFields(updatedCard);
  
  return {
    id: updatedCard.id || crypto.randomUUID(),
    what: updatedCard.what || '',
    when: updatedCard.when || [],
    where: updatedCard.where || { moduleId: '', moduleName: '', environment: 'DEV' },
    expected: updatedCard.expected || '',
    forbidden: updatedCard.forbidden || [],
    confidence: updatedCard.confidence ?? 0.85,
    severity: updatedCard.severity || 'Medium',
    createdAt: updatedCard.createdAt || new Date().toISOString(),
    createdBy: updatedCard.createdBy,
    templateId: updatedCard.templateId,
    templateName: updatedCard.templateName,
    isComplete: missingFields.length === 0,
    missingFields,
    status: missingFields.length === 0 ? 'pending_confirmation' : 'incomplete'
  };
}

/**
 * Calculate which required fields are still missing
 */
function calculateMissingFields(card: Partial<TestIntentCard>): string[] {
  const missing: string[] = [];
  
  if (!card.what || card.what.trim().length === 0) missing.push('WHAT');
  if (!card.when || card.when.length === 0) missing.push('WHEN');
  if (!card.where || !card.where.moduleId) missing.push('WHERE');
  if (!card.expected || card.expected.trim().length === 0) missing.push('EXPECTED');
  if (!card.forbidden || card.forbidden.length === 0) missing.push('FORBIDDEN');
  if (card.confidence === undefined) missing.push('CONFIDENCE');
  if (!card.severity) missing.push('SEVERITY');
  
  return missing;
}

/**
 * Format clarification message for display
 */
export function formatClarificationMessage(result: ClarificationResult): string {
  if (!result.needsClarification) {
    return 'All required fields are populated. Ready for confirmation.';
  }
  
  let message = '⚠️ **I can run this test, but I need:**\n\n';
  
  for (const question of result.questions) {
    message += `• **${question.field.toUpperCase()}**: ${question.question}\n`;
    
    if (question.options && question.options.length > 0) {
      message += `  _Options: ${question.options.slice(0, 5).join(', ')}${question.options.length > 5 ? '...' : ''}_\n`;
    }
  }
  
  message += '\n**Execution is blocked until all fields are provided.**';
  
  return message;
}
