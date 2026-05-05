import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { AnalysisService } from './analysis-service.ts';
import { AnalysisRequest } from './types.ts';
import { ModelRegistry } from './model-registry.ts';
import { getRequestCorsHeaders, handleCorsPreflightRequest } from '../_shared/applySecureCors.ts';

serve(async (req) => {
  // SECURITY FIX: Handle CORS with secure validation
  const corsPreflightResponse = handleCorsPreflightRequest(req);
  if (corsPreflightResponse) return corsPreflightResponse;
  
  const corsHeaders = getRequestCorsHeaders(req);

  try {
    console.log('Medical image analysis request received');
    
    const requestBody = await req.json();
    console.log('Request body:', JSON.stringify(requestBody, null, 2));
    
    const { imageUrl, imageType, bodyPart, aiModel }: AnalysisRequest = requestBody;
    
    // Validate required fields
    if (!imageUrl || !imageType || !bodyPart || !aiModel) {
      console.error('Missing required fields:', { imageUrl: !!imageUrl, imageType: !!imageType, bodyPart: !!bodyPart, aiModel: !!aiModel });
      throw new Error('Missing required fields: imageUrl, imageType, bodyPart, and aiModel are required');
    }
    
    // Check what type of model we're dealing with
    const modelInfo = ModelRegistry.getBestModel(imageType, bodyPart, aiModel);
    console.log(`Model analysis: ${modelInfo.name}, Medgemma: ${modelInfo.isMedgemma || false}, Gemini Vision: ${modelInfo.isGeminiVision || false}, independent: ${!modelInfo.isGeminiVision && !modelInfo.isMedgemma}`);
    
    let analysisService;
    
    // SECURITY FIX: Get API keys from environment - no hardcoded fallbacks
    const geminiApiKey = Deno.env.get('GEMINI_API_KEY');
    
    // Try all possible HuggingFace environment variable names
    const huggingFaceApiKey = Deno.env.get('HUGGING_FACE_ACCESS_TOKEN') || 
                              Deno.env.get('HUGGING_FACE_TOKEN') || 
                              Deno.env.get('Hugging_Face_Token') || 
                              Deno.env.get('HUGGINGFACE_API_KEY') ||
                              Deno.env.get('HF_TOKEN');
    
    // Get HuggingFace user credentials for enhanced authentication
    const huggingFaceUserId = Deno.env.get('HUGGING_FACE_USER_ID');
    const huggingFacePassword = Deno.env.get('HUGGING_FACE_PASSWORD');
    
    console.log('Available API keys and credentials:', {
      gemini: !!geminiApiKey,
      huggingface: !!huggingFaceApiKey,
      huggingfaceKeyPreview: huggingFaceApiKey ? `${huggingFaceApiKey.substring(0, 6)}...` : 'not found',
      huggingfaceUserId: !!huggingFaceUserId,
      huggingfacePassword: !!huggingFacePassword,
      envVarNames: {
        HUGGING_FACE_ACCESS_TOKEN: !!Deno.env.get('HUGGING_FACE_ACCESS_TOKEN'),
        HUGGING_FACE_TOKEN: !!Deno.env.get('HUGGING_FACE_TOKEN'),
        Hugging_Face_Token: !!Deno.env.get('Hugging_Face_Token'),
        HUGGINGFACE_API_KEY: !!Deno.env.get('HUGGINGFACE_API_KEY'),
        HF_TOKEN: !!Deno.env.get('HF_TOKEN'),
        HUGGING_FACE_USER_ID: !!Deno.env.get('HUGGING_FACE_USER_ID'),
        HUGGING_FACE_PASSWORD: !!Deno.env.get('HUGGING_FACE_PASSWORD')
      }
    });
    
    if (modelInfo.isMedgemma && !huggingFaceApiKey) {
      console.error('No HuggingFace API key found. Checked: HUGGING_FACE_ACCESS_TOKEN, HUGGING_FACE_TOKEN, Hugging_Face_Token, HUGGINGFACE_API_KEY, HF_TOKEN');
      throw new Error('HuggingFace API key required for Medgemma models but not provided. Please configure your HuggingFace API key in Supabase secrets.');
    }
    
    if (modelInfo.isGeminiVision && !geminiApiKey) {
      throw new Error('Gemini API key required for Gemini Vision model but not provided');
    }
    
    // Initialize analysis service with appropriate API keys and enhanced credentials
    analysisService = new AnalysisService(geminiApiKey, huggingFaceApiKey, huggingFaceUserId, huggingFacePassword);
    
    console.log('Starting analysis with:', { 
      imageType, 
      bodyPart, 
      aiModel, 
      modelType: modelInfo.isMedgemma ? 'Medgemma' : (modelInfo.isGeminiVision ? 'Gemini Vision' : 'Independent API'),
      usingHuggingFace: !!huggingFaceApiKey,
      huggingFaceKeyLength: huggingFaceApiKey?.length || 0,
      enhancedAuth: !!(huggingFaceUserId && huggingFacePassword)
    });

    const analysisResult = await analysisService.analyze({
      imageUrl,
      imageType,
      bodyPart,
      aiModel
    });

    console.log('Analysis completed successfully:', analysisResult);

    return new Response(
      JSON.stringify(analysisResult),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in medical image analysis:', error);
    
    // Get request data for fallback response
    let requestData: AnalysisRequest;
    try {
      requestData = await req.clone().json();
    } catch {
      requestData = {
        imageUrl: '',
        imageType: 'x-ray',
        bodyPart: 'unknown',
        aiModel: 'Medgemma-7B'
      };
    }
    
    // Provide more detailed error information
    let errorMessage = 'Analysis failed';
    let errorDetails = error instanceof Error ? error.message : String(error) || 'Unknown error occurred';
    
    if (error instanceof Error && error.message?.includes('HuggingFace API key required')) {
      errorMessage = 'HuggingFace API key configuration issue';
      errorDetails = 'Medgemma models require HuggingFace API authentication. Please ensure your HuggingFace API key is properly configured in Supabase secrets as HUGGING_FACE_ACCESS_TOKEN.';
    } else if (error instanceof Error && error.message?.includes('Gemini API key required')) {
      errorMessage = 'Gemini API key required';
      errorDetails = 'This model requires Gemini API authentication. Please configure your Gemini API key.';
    } else if (error instanceof Error && error.message?.includes('Failed to fetch image')) {
      errorMessage = 'Image access failed';
      errorDetails = 'Unable to fetch the image from the provided URL. Please check if the image is accessible.';
    } else if (error instanceof Error && error.message?.includes('Model is loading')) {
      errorMessage = 'Model loading';
      errorDetails = 'The AI model is currently loading. Please wait a moment and try again.';
    } else if (error instanceof Error && (error.message?.includes('authentication failed') || error.message?.includes('Invalid credentials'))) {
      errorMessage = 'API authentication failed';
      errorDetails = 'The HuggingFace API key appears to be invalid or incorrectly formatted. Please check your API key configuration.';
    }

    const fallbackResult = {
      error: errorMessage,
      details: errorDetails,
      findings: `Unable to analyze image at this time. ${errorDetails}`,
      confidence_score: 0,
      detected_conditions: ['Analysis Unavailable'],
      recommendations: [
        'Please try again in a few moments',
        'If the issue persists, contact support',
        'Ensure the image is clear and properly formatted'
      ],
      ai_model_used: requestData.aiModel || 'Unknown',
      raw_predictions: null
    };

    return new Response(
      JSON.stringify(fallbackResult),
      { 
        status: 200, // Return 200 instead of 500 to avoid triggering client-side error handling
        headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
      }
    );
  }
});
