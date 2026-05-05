# Dermatology AI

## Overview

The Forecura Dermatology AI module provides skin condition analysis using computer vision and deep learning. It supports lesion classification, skin health assessment, and integration with SkinGPT for conversational dermatology assistance.

---

## Capabilities

### Detectable Conditions
| Category | Conditions |
|----------|------------|
| Benign Lesions | Seborrheic keratosis, Dermatofibroma, Nevus |
| Malignant Lesions | Melanoma, BCC, SCC (screening only) |
| Inflammatory | Psoriasis, Eczema, Dermatitis |
| Infectious | Fungal infections, Viral warts |
| Acne | Comedonal, Inflammatory, Cystic |
| Pigmentation | Melasma, Vitiligo, Hyperpigmentation |

### Analysis Features
- Lesion segmentation and measurement
- Asymmetry, Border, Color, Diameter (ABCD) analysis
- Dermoscopic pattern recognition
- Body location mapping
- Progression tracking

---

## Architecture

```
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Image     │───▶│   Skin      │───▶│   Lesion    │
│   Capture   │    │  Detection  │    │Segmentation │
└─────────────┘    └─────────────┘    └──────┬──────┘
                                              │
                                              ▼
┌─────────────┐    ┌─────────────┐    ┌─────────────┐
│   Report    │◀───│   SkinGPT   │◀───│  Condition  │
│  Generation │    │   Analysis  │    │Classification│
└─────────────┘    └─────────────┘    └─────────────┘
```

---

## Implementation

### Dermatology Analysis Service

```typescript
// src/services/aiDermatologyService.ts
export const aiDermatologyService = {
  /**
   * Analyze skin image
   */
  async analyzeImage(
    imageUrl: string,
    bodyLocation: string,
    userId: string
  ): Promise<DermatologyAnalysisResult> {
    const { data, error } = await supabase.functions.invoke(
      'dermatology-ai-analysis',
      {
        body: { imageUrl, bodyLocation, userId }
      }
    );
    
    if (error) throw error;
    
    // Store analysis
    await supabase.from('ai_dermatology_analyses').insert({
      user_id: userId,
      image_url: imageUrl,
      body_location: bodyLocation,
      skin_condition: data.primaryDiagnosis,
      ai_diagnoses: data.differentialDiagnoses,
      confidence_score: data.confidence,
      ai_model: data.modelVersion
    });
    
    return data;
  },
  
  /**
   * Get SkinGPT consultation
   */
  async consultSkinGPT(
    query: string,
    imageUrl?: string,
    context?: DermatologyContext
  ): Promise<SkinGPTResponse> {
    const { data } = await supabase.functions.invoke('skingpt-inference', {
      body: { query, imageUrl, context }
    });
    
    return data;
  }
};
```

### Image Capture Component

```typescript
// src/components/ai-dermatology/SkinImageCapture.tsx
const SkinImageCapture = ({ onCapture }: { onCapture: (url: string) => void }) => {
  const [bodyLocation, setBodyLocation] = useState<string>('');
  
  const handleCapture = async (file: File) => {
    // Upload image
    const { data } = await supabase.storage
      .from('dermatology-images')
      .upload(`${user.id}/${Date.now()}.jpg`, file);
    
    const url = supabase.storage
      .from('dermatology-images')
      .getPublicUrl(data.path).data.publicUrl;
    
    onCapture(url);
  };
  
  return (
    <div className="space-y-6">
      {/* Body Location Selector */}
      <BodyMapSelector
        value={bodyLocation}
        onChange={setBodyLocation}
      />
      
      {/* Camera/Upload */}
      <div className="flex gap-4">
        <CameraCapture onCapture={handleCapture} />
        <ImageUploader onUpload={handleCapture} />
      </div>
      
      {/* Capture Guidelines */}
      <CaptureGuidelines />
    </div>
  );
};
```

### Analysis Results

```typescript
// src/components/ai-dermatology/DermatologyResults.tsx
const DermatologyResults = ({ result }: { result: DermatologyAnalysisResult }) => {
  return (
    <div className="space-y-6">
      {/* Primary Diagnosis */}
      <Card>
        <CardHeader>
          <CardTitle>Analysis Result</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4">
            <ConditionIcon condition={result.primaryDiagnosis} />
            <div>
              <h3 className="text-xl font-semibold">
                {result.primaryDiagnosis}
              </h3>
              <p className="text-muted-foreground">
                {result.description}
              </p>
            </div>
          </div>
          <ConfidenceMeter score={result.confidence} />
        </CardContent>
      </Card>
      
      {/* ABCD Analysis (for lesions) */}
      {result.abcdAnalysis && (
        <Card>
          <CardHeader>
            <CardTitle>ABCD Analysis</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <ABCDScore label="Asymmetry" score={result.abcdAnalysis.a} />
              <ABCDScore label="Border" score={result.abcdAnalysis.b} />
              <ABCDScore label="Color" score={result.abcdAnalysis.c} />
              <ABCDScore label="Diameter" score={result.abcdAnalysis.d} />
            </div>
          </CardContent>
        </Card>
      )}
      
      {/* Differential Diagnoses */}
      <Card>
        <CardHeader>
          <CardTitle>Other Possibilities</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {result.differentialDiagnoses.map((dx, i) => (
              <li key={i} className="flex justify-between">
                <span>{dx.condition}</span>
                <Badge variant="outline">{(dx.probability * 100).toFixed(0)}%</Badge>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
      
      {/* Recommendations */}
      <RecommendationsCard recommendations={result.recommendations} />
      
      {/* Warning for concerning findings */}
      {result.requiresAttention && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Medical Attention Recommended</AlertTitle>
          <AlertDescription>
            This finding may require professional evaluation. 
            Please consult a dermatologist.
          </AlertDescription>
        </Alert>
      )}
    </div>
  );
};
```

---

## SkinGPT Integration

### Conversational Dermatology

```typescript
// src/components/ai-dermatology/SkinGPTChat.tsx
const SkinGPTChat = () => {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [attachedImage, setAttachedImage] = useState<string | null>(null);
  
  const sendMessage = async () => {
    const userMessage: ChatMessage = {
      role: 'user',
      content: input,
      imageUrl: attachedImage
    };
    
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setAttachedImage(null);
    
    // Get SkinGPT response
    const response = await aiDermatologyService.consultSkinGPT(
      input,
      attachedImage,
      { previousMessages: messages }
    );
    
    setMessages(prev => [...prev, {
      role: 'assistant',
      content: response.message,
      analysis: response.analysis
    }]);
  };
  
  return (
    <div className="flex flex-col h-full">
      <ChatMessages messages={messages} />
      
      <div className="border-t p-4">
        {attachedImage && (
          <AttachedImagePreview
            url={attachedImage}
            onRemove={() => setAttachedImage(null)}
          />
        )}
        
        <div className="flex gap-2">
          <ImageAttachButton onAttach={setAttachedImage} />
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Describe your skin concern..."
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
          />
          <Button onClick={sendMessage}>Send</Button>
        </div>
      </div>
    </div>
  );
};
```

---

## Edge Functions

### dermatology-ai-analysis

Main dermatology analysis engine.

```typescript
// supabase/functions/dermatology-ai-analysis/index.ts
serve(async (req) => {
  const { imageUrl, bodyLocation, userId } = await req.json();
  
  // 1. Image preprocessing
  const processed = await preprocessImage(imageUrl);
  
  // 2. Skin detection
  const skinRegions = await detectSkinRegions(processed);
  
  // 3. Lesion segmentation
  const lesions = await segmentLesions(skinRegions);
  
  // 4. Feature extraction
  const features = extractDermatologyFeatures(lesions);
  
  // 5. Classification
  const classification = await classifyCondition(features);
  
  // 6. ABCD analysis for lesions
  const abcd = lesions.length > 0 
    ? calculateABCD(lesions[0]) 
    : null;
  
  // 7. Generate recommendations
  const recommendations = generateRecommendations(
    classification,
    bodyLocation
  );
  
  return new Response(JSON.stringify({
    primaryDiagnosis: classification.primary,
    differentialDiagnoses: classification.differentials,
    confidence: classification.confidence,
    abcdAnalysis: abcd,
    recommendations,
    requiresAttention: classification.urgency === 'high',
    modelVersion: 'derm-v1.5'
  }));
});
```

### skingpt-inference

SkinGPT conversational AI.

### agentic-dermatology-ml

Multi-agent dermatology workflow.

---

## Database Schema

```sql
CREATE TABLE public.ai_dermatology_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  
  -- Image data
  image_url TEXT,
  body_location TEXT,
  
  -- Analysis results
  skin_condition TEXT,
  ai_diagnoses JSONB, -- [{condition, probability}]
  confidence_score NUMERIC,
  
  -- Advanced metrics
  advanced_dermatology_metrics JSONB,
  image_processing_results JSONB,
  feature_importance JSONB,
  
  -- AI metadata
  ai_model TEXT,
  ml_model_version TEXT,
  
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Agentic dermatology workflows
CREATE TABLE public.agentic_dermatology_workflows (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES profiles(id),
  workflow_name TEXT,
  workflow_status TEXT,
  workflow_metadata JSONB,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## Body Map Component

```typescript
// src/components/ai-dermatology/BodyMapSelector.tsx
const BodyMapSelector = ({ value, onChange }: BodyMapProps) => {
  const bodyParts = [
    { id: 'face', label: 'Face', x: 50, y: 10 },
    { id: 'neck', label: 'Neck', x: 50, y: 18 },
    { id: 'chest', label: 'Chest', x: 50, y: 28 },
    { id: 'left_arm', label: 'Left Arm', x: 25, y: 35 },
    { id: 'right_arm', label: 'Right Arm', x: 75, y: 35 },
    // ... more body parts
  ];
  
  return (
    <div className="relative w-full max-w-md mx-auto">
      <BodyOutlineSVG />
      {bodyParts.map(part => (
        <button
          key={part.id}
          className={cn(
            "absolute w-8 h-8 rounded-full border-2",
            value === part.id 
              ? "bg-primary border-primary" 
              : "bg-background border-muted-foreground"
          )}
          style={{ left: `${part.x}%`, top: `${part.y}%` }}
          onClick={() => onChange(part.id)}
          title={part.label}
        />
      ))}
    </div>
  );
};
```

---

## Routes

| Route | Component | Description |
|-------|-----------|-------------|
| `/ai/dermatology` | DermatologyPage | Main dashboard |
| `/ai/dermatology/analyze` | AnalyzePage | New analysis |
| `/ai/dermatology/chat` | SkinGPTChatPage | SkinGPT consultation |
| `/ai/dermatology/history` | HistoryPage | Past analyses |

---

## Components

| Component | Path | Purpose |
|-----------|------|---------|
| `SkinImageCapture` | `src/components/ai-dermatology/SkinImageCapture.tsx` | Image capture |
| `DermatologyResults` | `src/components/ai-dermatology/DermatologyResults.tsx` | Results display |
| `BodyMapSelector` | `src/components/ai-dermatology/BodyMapSelector.tsx` | Location selection |
| `SkinGPTChat` | `src/components/ai-dermatology/SkinGPTChat.tsx` | Chat interface |

---

## Related Documentation

- [VitalFusion AI](./vitalfusion-ai.md)
- [Wound Management](../04-clinical-modules/wound-management.md)
