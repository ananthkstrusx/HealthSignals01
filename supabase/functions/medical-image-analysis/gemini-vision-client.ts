
export class GeminiVisionClient {
  private apiKey: string;

  constructor(apiKey: string) {
    this.apiKey = apiKey;
  }

  async analyzeImage(imageUrl: string, imageType: string, bodyPart: string): Promise<any> {
    console.log(`Analyzing ${imageType} of ${bodyPart} using Gemini Vision API`);
    
    try {
      // Fetch the image and convert to base64
      const imageResponse = await fetch(imageUrl);
      if (!imageResponse.ok) {
        throw new Error(`Failed to fetch image: ${imageResponse.statusText}`);
      }
      
      const imageBuffer = await imageResponse.arrayBuffer();
      const base64Image = btoa(String.fromCharCode(...new Uint8Array(imageBuffer)));
      
      // Get MIME type from the response
      const mimeType = imageResponse.headers.get('content-type') || 'image/jpeg';
      
      const prompt = this.buildMedicalPrompt(imageType, bodyPart);
      
      const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          contents: [{
            parts: [
              {
                text: prompt
              },
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64Image
                }
              }
            ]
          }],
          generationConfig: {
            temperature: 0.3,
            topK: 40,
            topP: 0.95,
            maxOutputTokens: 2000,
          }
        }),
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Gemini Vision API error:', errorText);
        throw new Error(`Gemini Vision API error: ${response.statusText}`);
      }

      const data = await response.json();
      const analysisText = data.candidates[0].content.parts[0].text;
      
      console.log('Gemini Vision raw response:', analysisText);
      
      return this.parseGeminiResponse(analysisText, imageType, bodyPart);
    } catch (error) {
      console.error('Error in Gemini Vision analysis:', error);
      throw error;
    }
  }

  private buildMedicalPrompt(imageType: string, bodyPart: string): string {
    const basePrompt = `You are an expert medical imaging AI assistant. Analyze this ${imageType} image of the ${bodyPart} and provide a comprehensive medical assessment.

CRITICAL: Respond with a valid JSON object containing:
- findings: Detailed description of what you observe
- confidence_score: Your confidence level (0-100)
- detected_conditions: Array of potential conditions identified
- pneumonia_probability: (for chest X-rays) Probability of pneumonia (0-1)
- normal_probability: (for chest X-rays) Probability of normal findings (0-1)
- additional_findings: Array of other notable observations
- recommendations: Array of clinical recommendations
- severity_assessment: Overall severity (mild, moderate, severe)
- technical_quality: Assessment of image quality

Focus on:`;

    const specificInstructions = {
      'x-ray': {
        'chest': '- Lung opacity, consolidation, pneumothorax\n- Heart size and position\n- Pleural effusions\n- Pneumonia indicators\n- COVID-19 signs\n- Pulmonary edema',
        'default': '- Bone fractures, dislocations\n- Joint abnormalities\n- Soft tissue changes\n- Alignment issues'
      },
      'ct': {
        'chest': '- Pulmonary nodules, masses\n- Lymphadenopathy\n- Pulmonary embolism\n- Interstitial lung disease',
        'brain': '- Hemorrhage, infarcts\n- Mass lesions\n- Ventricular size\n- Midline shift',
        'default': '- Organ abnormalities\n- Masses or lesions\n- Inflammatory changes'
      },
      'mri': {
        'brain': '- White matter lesions\n- Tumor characteristics\n- Vascular abnormalities\n- Structural changes',
        'default': '- Soft tissue contrast\n- Joint abnormalities\n- Ligament injuries\n- Inflammation'
      },
      'ultrasound': {
        'abdomen': '- Organ echogenicity\n- Fluid collections\n- Gallbladder pathology\n- Kidney abnormalities',
        'cardiac': '- Wall motion abnormalities\n- Valve function\n- Chamber dimensions\n- Pericardial effusion',
        'default': '- Tissue echogenicity\n- Fluid collections\n- Organ dimensions'
      }
    };

    const modalityInstructions = (specificInstructions as Record<string, any>)[imageType.toLowerCase()] || (specificInstructions as any)['x-ray'];
    const bodyPartInstructions = modalityInstructions[bodyPart.toLowerCase()] || modalityInstructions['default'] || modalityInstructions;

    return `${basePrompt}
${bodyPartInstructions}

IMPORTANT: 
- Provide specific, evidence-based observations
- Include confidence levels for each finding
- Suggest appropriate follow-up when indicated
- Note any limitations in image quality
- Always include medical disclaimer about professional consultation

Respond ONLY with valid JSON format.`;
  }

  private parseGeminiResponse(analysisText: string, imageType: string, bodyPart: string): any {
    try {
      // Try to extract JSON from the response
      const jsonMatch = analysisText.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        
        // Ensure all required fields are present with proper defaults
        return {
          findings: parsed.findings || 'Analysis completed by Gemini Vision AI',
          confidence_score: Math.min(Math.max(parsed.confidence_score || 75, 0), 100),
          detected_conditions: Array.isArray(parsed.detected_conditions) ? parsed.detected_conditions : [],
          pneumonia_probability: imageType === 'x-ray' && bodyPart.toLowerCase().includes('chest') 
            ? (parsed.pneumonia_probability || 0) : undefined,
          normal_probability: imageType === 'x-ray' && bodyPart.toLowerCase().includes('chest') 
            ? (parsed.normal_probability || 0.7) : undefined,
          additional_findings: Array.isArray(parsed.additional_findings) ? parsed.additional_findings : [],
          recommendations: Array.isArray(parsed.recommendations) ? parsed.recommendations : 
            ['Clinical correlation recommended', 'Follow-up with healthcare provider'],
          severity_assessment: parsed.severity_assessment || 'mild',
          technical_quality: parsed.technical_quality || 'adequate',
          ai_model_used: 'Gemini Vision 1.5 Flash',
          analysis_type: 'vision_ai'
        };
      }
    } catch (parseError) {
      console.error('Failed to parse Gemini response as JSON:', parseError);
    }

    // Fallback parsing for non-JSON responses
    return {
      findings: analysisText.substring(0, 1000) + (analysisText.length > 1000 ? '...' : ''),
      confidence_score: 70,
      detected_conditions: ['Analysis requires clinical correlation'],
      additional_findings: ['Detailed analysis provided in findings'],
      recommendations: ['Clinical correlation recommended', 'Follow-up with healthcare provider'],
      severity_assessment: 'mild',
      technical_quality: 'adequate',
      ai_model_used: 'Gemini Vision 1.5 Flash',
      analysis_type: 'vision_ai'
    };
  }
}
