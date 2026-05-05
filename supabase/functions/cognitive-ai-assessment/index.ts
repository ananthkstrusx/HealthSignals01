import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { SecurityHeadersMiddleware } from '../_shared/securityHeaders.ts';

interface CognitiveAssessmentRequest {
  assessmentType: string;
  responses: Record<string, any>;
  demographics?: {
    age?: number;
    education?: string;
    language?: string;
  };
}

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin || undefined);
  
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { assessmentType, responses, demographics }: CognitiveAssessmentRequest = await req.json();
    
    console.log(`Processing ${assessmentType} cognitive assessment`);

    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    // Create assessment-specific prompts based on cognitive domains
    const assessmentPrompt = createAssessmentPrompt(assessmentType, responses, demographics);

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${openAIApiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4.1-2025-04-14',
        messages: [
          {
            role: 'system',
            content: `You are a clinical neuropsychologist AI assistant specialized in cognitive assessment analysis. You analyze responses to cognitive tests like Montreal Cognitive Assessment (MoCA), SAGE, and similar validated instruments. 

Your task is to:
1. Analyze cognitive responses across key domains: memory, attention, language, reasoning/executive function
2. Provide scores from 0-100 for each domain based on established cognitive assessment criteria
3. Give an overall cognitive score
4. Identify potential areas of concern
5. Provide recommendations based on the assessment results

Always provide scores that align with clinical standards and be conservative in your assessments. Consider age, education, and cultural factors when available.

Respond with a JSON object containing:
{
  "memoryScore": number (0-100),
  "attentionScore": number (0-100), 
  "languageScore": number (0-100),
  "reasoningScore": number (0-100),
  "overallScore": number (0-100),
  "domainAnalysis": {
    "memory": "detailed analysis",
    "attention": "detailed analysis", 
    "language": "detailed analysis",
    "reasoning": "detailed analysis"
  },
  "cognitiveProfile": "overall cognitive profile summary",
  "recommendations": ["recommendation1", "recommendation2"],
  "riskFactors": ["factor1", "factor2"],
  "confidenceLevel": number (0-100)
}`
          },
          {
            role: 'user',
            content: assessmentPrompt
          }
        ],
        temperature: 0.3,
        max_tokens: 2000
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.statusText}`);
    }

    const data = await response.json();
    const assessmentResult = JSON.parse(data.choices[0].message.content);

    // Validate and ensure scores are within expected ranges
    const validatedResult = {
      memory_score: Math.max(0, Math.min(100, assessmentResult.memoryScore || 75)),
      attention_score: Math.max(0, Math.min(100, assessmentResult.attentionScore || 75)),
      language_score: Math.max(0, Math.min(100, assessmentResult.languageScore || 75)),
      reasoning_score: Math.max(0, Math.min(100, assessmentResult.reasoningScore || 75)),
      overall_score: Math.max(0, Math.min(100, assessmentResult.overallScore || 75)),
      domain_analysis: assessmentResult.domainAnalysis || {},
      cognitive_profile: assessmentResult.cognitiveProfile || "Assessment completed",
      recommendations: assessmentResult.recommendations || [],
      risk_factors: assessmentResult.riskFactors || [],
      confidence_level: Math.max(0, Math.min(100, assessmentResult.confidenceLevel || 85)),
      raw_analysis: assessmentResult
    };

    console.log('Cognitive assessment completed successfully');

    return new Response(JSON.stringify(validatedResult), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200
    });

  } catch (error) {
    console.error('Error in cognitive assessment:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Cognitive assessment failed',
        details: (error instanceof Error ? error.message : String(error)) 
      }),
      { 
        status: 500, 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});

function createAssessmentPrompt(assessmentType: string, responses: Record<string, any>, demographics?: any): string {
  let prompt = `Cognitive Assessment Type: ${assessmentType}\n\n`;
  
  if (demographics) {
    prompt += `Demographics:\n`;
    if (demographics.age) prompt += `- Age: ${demographics.age}\n`;
    if (demographics.education) prompt += `- Education: ${demographics.education}\n`;
    if (demographics.language) prompt += `- Primary Language: ${demographics.language}\n`;
    prompt += `\n`;
  }

  prompt += `Assessment Responses:\n`;
  
  // Process responses based on assessment type
  switch (assessmentType.toLowerCase()) {
    case 'comprehensive':
    case 'moca':
      prompt += processMoCAResponses(responses);
      break;
    case 'sage':
      prompt += processSAGEResponses(responses);
      break;
    case 'memory':
      prompt += processMemoryResponses(responses);
      break;
    case 'attention':
      prompt += processAttentionResponses(responses);
      break;
    case 'language':
      prompt += processLanguageResponses(responses);
      break;
    case 'executive':
      prompt += processExecutiveResponses(responses);
      break;
    default:
      prompt += processGeneralResponses(responses);
  }

  prompt += `\nPlease analyze these responses according to established cognitive assessment standards and provide detailed scoring and recommendations.`;
  
  return prompt;
}

function processMoCAResponses(responses: Record<string, any>): string {
  let analysis = `Montreal Cognitive Assessment (MoCA) Style Responses:\n`;
  
  if (responses.trailMaking) {
    analysis += `- Trail Making: ${responses.trailMaking}\n`;
  }
  if (responses.clockDrawing) {
    analysis += `- Clock Drawing: ${responses.clockDrawing}\n`;
  }
  if (responses.wordRecall) {
    analysis += `- Word Recall: ${responses.wordRecall}\n`;
  }
  if (responses.attention) {
    analysis += `- Attention Tasks: ${responses.attention}\n`;
  }
  if (responses.language) {
    analysis += `- Language Tasks: ${responses.language}\n`;
  }
  if (responses.abstraction) {
    analysis += `- Abstraction: ${responses.abstraction}\n`;
  }
  if (responses.orientation) {
    analysis += `- Orientation: ${responses.orientation}\n`;
  }
  
  return analysis;
}

function processSAGEResponses(responses: Record<string, any>): string {
  let analysis = `Self-Administered Gerocognitive Exam (SAGE) Style Responses:\n`;
  
  if (responses.naming) {
    analysis += `- Object Naming: ${responses.naming}\n`;
  }
  if (responses.similarities) {
    analysis += `- Similarities: ${responses.similarities}\n`;
  }
  if (responses.calculations) {
    analysis += `- Calculations: ${responses.calculations}\n`;
  }
  if (responses.constructionalPraxis) {
    analysis += `- Constructional Praxis: ${responses.constructionalPraxis}\n`;
  }
  if (responses.memoryRegistration) {
    analysis += `- Memory Registration: ${responses.memoryRegistration}\n`;
  }
  if (responses.memoryRecall) {
    analysis += `- Memory Recall: ${responses.memoryRecall}\n`;
  }
  
  return analysis;
}

function processMemoryResponses(responses: Record<string, any>): string {
  let analysis = `Memory Assessment Responses:\n`;
  
  if (responses.immediateRecall) {
    analysis += `- Immediate Recall: ${responses.immediateRecall}\n`;
  }
  if (responses.delayedRecall) {
    analysis += `- Delayed Recall: ${responses.delayedRecall}\n`;
  }
  if (responses.recognition) {
    analysis += `- Recognition: ${responses.recognition}\n`;
  }
  if (responses.workingMemory) {
    analysis += `- Working Memory: ${responses.workingMemory}\n`;
  }
  
  return analysis;
}

function processAttentionResponses(responses: Record<string, any>): string {
  let analysis = `Attention Assessment Responses:\n`;
  
  if (responses.sustainedAttention) {
    analysis += `- Sustained Attention: ${responses.sustainedAttention}\n`;
  }
  if (responses.dividedAttention) {
    analysis += `- Divided Attention: ${responses.dividedAttention}\n`;
  }
  if (responses.selectiveAttention) {
    analysis += `- Selective Attention: ${responses.selectiveAttention}\n`;
  }
  
  return analysis;
}

function processLanguageResponses(responses: Record<string, any>): string {
  let analysis = `Language Assessment Responses:\n`;
  
  if (responses.verbalFluency) {
    analysis += `- Verbal Fluency: ${responses.verbalFluency}\n`;
  }
  if (responses.comprehension) {
    analysis += `- Comprehension: ${responses.comprehension}\n`;
  }
  if (responses.naming) {
    analysis += `- Naming: ${responses.naming}\n`;
  }
  
  return analysis;
}

function processExecutiveResponses(responses: Record<string, any>): string {
  let analysis = `Executive Function Assessment Responses:\n`;
  
  if (responses.planning) {
    analysis += `- Planning: ${responses.planning}\n`;
  }
  if (responses.problemSolving) {
    analysis += `- Problem Solving: ${responses.problemSolving}\n`;
  }
  if (responses.inhibition) {
    analysis += `- Inhibition: ${responses.inhibition}\n`;
  }
  if (responses.setShifting) {
    analysis += `- Set Shifting: ${responses.setShifting}\n`;
  }
  
  return analysis;
}

function processGeneralResponses(responses: Record<string, any>): string {
  let analysis = `General Cognitive Responses:\n`;
  
  Object.entries(responses).forEach(([key, value]) => {
    analysis += `- ${key}: ${value}\n`;
  });
  
  return analysis;
}
