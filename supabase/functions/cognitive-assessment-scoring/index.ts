import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';
import { getSecureCorsHeaders } from '../_shared/corsSecure.ts';
import { handleValidationError, sanitizeString } from '../_shared/inputValidation.ts';

interface CognitiveResponse {
  testType: 'memory' | 'attention' | 'language' | 'executive';
  prompt: string;
  userResponse: string;
  expectedKeywords?: string[];
  responseLatencyMs?: number;
  userAge?: number;
}

// Input validation schema
const requestSchema = z.object({
  testType: z.enum(['memory', 'attention', 'language', 'executive']),
  prompt: z.string().min(1).max(2000),
  userResponse: z.string().min(1).max(5000),
  expectedKeywords: z.array(z.string()).default([]),
  responseLatencyMs: z.number().min(0).default(0),
  userAge: z.number().min(18).max(120).default(45)
});

serve(async (req) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getSecureCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const body = await req.json();
    
    // Validate input
    const validationResult = requestSchema.safeParse(body);
    if (!validationResult.success) {
      return handleValidationError(validationResult.error, corsHeaders);
    }
    
    const { testType, prompt, userResponse, expectedKeywords, responseLatencyMs, userAge } = validationResult.data;

    console.log(`Processing ${testType} cognitive assessment`);

    // Build test-specific system prompt
    let systemPrompt = '';
    let scoringCriteria = '';

    switch (testType) {
      case 'memory':
        systemPrompt = `You are a clinical neuropsychologist specializing in memory assessment. 
Evaluate the user's recall accuracy, semantic coherence, and retention quality.`;
        scoringCriteria = `
- Recall Accuracy: How many expected keywords/concepts were mentioned?
- Semantic Coherence: Does the response make logical sense?
- Detail Richness: Level of detail in the recall
- Confabulation Detection: Any false memories or fabricated details?
Score from 0-100 where 100 = perfect recall with rich detail.`;
        break;

      case 'attention':
        systemPrompt = `You are a clinical neuropsychologist specializing in attention and focus assessment.
Evaluate the user's ability to maintain focus, follow instructions, and respond accurately.`;
        scoringCriteria = `
- Response Accuracy: Correct vs incorrect responses
- Consistency: Stable performance throughout
- Impulsivity: Premature or random responses
- Sustained Focus: Ability to maintain attention
Score from 0-100 where 100 = perfect sustained attention.`;
        break;

      case 'language':
        systemPrompt = `You are a clinical neuropsychologist specializing in language and verbal fluency assessment.
Evaluate vocabulary, grammar, sentence structure, and verbal fluency.`;
        scoringCriteria = `
- Vocabulary Diversity: Range of words used
- Grammar and Syntax: Proper sentence structure
- Verbal Fluency: Flow and coherence
- Word-Finding: Ability to express thoughts without hesitation
Score from 0-100 where 100 = excellent language proficiency.`;
        break;

      case 'executive':
        systemPrompt = `You are a clinical neuropsychologist specializing in executive function assessment.
Evaluate planning, problem-solving, logical reasoning, and decision-making.`;
        scoringCriteria = `
- Logical Reasoning: Sound logical flow
- Problem-Solving: Effective strategies used
- Planning: Organized approach to the task
- Cognitive Flexibility: Ability to adapt thinking
Score from 0-100 where 100 = excellent executive function.`;
        break;
    }

    const LOVABLE_API_KEY = Deno.env.get('LOVABLE_API_KEY');
    if (!LOVABLE_API_KEY) {
      throw new Error('LOVABLE_API_KEY not configured');
    }

    const analysisPrompt = `
Test Type: ${testType.toUpperCase()}
Prompt Given: "${prompt}"
User Response: "${userResponse}"
Expected Keywords/Concepts: ${expectedKeywords.join(', ') || 'None specified'}
Response Latency: ${responseLatencyMs}ms
User Age: ${userAge}

${scoringCriteria}

Provide a detailed clinical assessment in the following JSON format:
{
  "rawScore": <number 0-100>,
  "normalizedScore": <number 0-100 adjusted for age ${userAge}>,
  "strengths": ["<strength 1>", "<strength 2>"],
  "concerns": ["<concern 1>", "<concern 2>"],
  "clinicalInterpretation": "<detailed interpretation>",
  "recommendations": ["<recommendation 1>", "<recommendation 2>"]
}
`;

    console.log('Calling Lovable AI for cognitive scoring...');

    const aiResponse = await fetch('https://ai.gateway.lovable.dev/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${LOVABLE_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'google/gemini-2.5-flash',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: analysisPrompt }
        ],
        temperature: 0.3, // Lower temperature for consistent clinical scoring
      }),
    });

    if (!aiResponse.ok) {
      const errorText = await aiResponse.text();
      console.error('AI API error:', aiResponse.status, errorText);
      throw new Error(`AI API returned ${aiResponse.status}: ${errorText}`);
    }

    const aiData = await aiResponse.json();
    const aiContent = aiData.choices[0].message.content;

    console.log('AI response received:', aiContent.substring(0, 200));

    // Parse JSON response
    let scoringResult;
    try {
      // Extract JSON from markdown code blocks if present
      const jsonMatch = aiContent.match(/```json\n([\s\S]*?)\n```/) || 
                       aiContent.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? (jsonMatch[1] || jsonMatch[0]) : aiContent;
      scoringResult = JSON.parse(jsonStr);
    } catch (e) {
      console.error('Failed to parse AI response as JSON:', e);
      // Fallback scoring
      scoringResult = {
        rawScore: 70,
        normalizedScore: 70,
        strengths: ["Response provided"],
        concerns: ["Unable to perform detailed analysis"],
        clinicalInterpretation: aiContent,
        recommendations: ["Repeat assessment if needed"]
      };
    }

    // Calculate additional metrics
    const wordCount = userResponse.split(/\s+/).length;
    const vocabularyDiversity = new Set(userResponse.toLowerCase().split(/\s+/)).size / wordCount;
    
    // Semantic similarity score (simplified)
    let semanticRecallScore = 0;
    if (expectedKeywords.length > 0) {
      const responseLower = userResponse.toLowerCase();
      const keywordsFound = expectedKeywords.filter(kw => 
        responseLower.includes(kw.toLowerCase())
      ).length;
      semanticRecallScore = (keywordsFound / expectedKeywords.length) * 100;
    }

    return new Response(
      JSON.stringify({
        success: true,
        testType,
        scoring: scoringResult,
        metrics: {
          wordCount,
          vocabularyDiversity: Math.round(vocabularyDiversity * 100),
          semanticRecallScore: Math.round(semanticRecallScore),
          responseLatencyMs
        },
        timestamp: new Date().toISOString()
      }),
      { 
        headers: { 
          ...corsHeaders, 
          'Content-Type': 'application/json' 
        } 
      }
    );

  } catch (error) {
    console.error('Cognitive assessment error:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error.message 
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
