
export interface ModelConfig {
  name: string;
  endpoint: string;
  imagingTypes: string[];
  bodyParts: string[];
  license: string;
  framework: string;
  edgeReady: boolean;
  description: string;
  isSimulated: boolean;
  isGeminiVision?: boolean;
  isMedgemma?: boolean;
}

export class ModelRegistry {
  private static models: ModelConfig[] = [
    // Medgemma models (Google's specialized medical AI)
    {
      name: 'Medgemma-7B',
      endpoint: 'https://api-inference.huggingface.co/models/google/medgemma-7b',
      imagingTypes: ['x-ray', 'ct', 'mri', 'ultrasound', 'pathology', 'other'],
      bodyParts: ['all'],
      license: 'Apache 2.0',
      framework: 'HuggingFace',
      edgeReady: true,
      description: 'Google Medgemma specialized medical AI for comprehensive medical image analysis',
      isSimulated: false,
      isMedgemma: true
    },
    {
      name: 'Medgemma-2B',
      endpoint: 'https://api-inference.huggingface.co/models/google/medgemma-2b-chat',
      imagingTypes: ['x-ray', 'ct', 'mri', 'ultrasound', 'pathology', 'other'],
      bodyParts: ['all'],
      license: 'Apache 2.0',
      framework: 'HuggingFace',
      edgeReady: true,
      description: 'Google Medgemma lightweight medical AI for fast medical image analysis',
      isSimulated: false,
      isMedgemma: true
    },
    // Gemini Vision AI model
    {
      name: 'Gemini Vision',
      endpoint: 'https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent',
      imagingTypes: ['x-ray', 'ct', 'mri', 'ultrasound', 'pathology', 'other'],
      bodyParts: ['all'],
      license: 'Google AI',
      framework: 'Gemini',
      edgeReady: true,
      description: 'Google Gemini Vision AI for comprehensive medical image analysis',
      isSimulated: false,
      isGeminiVision: true
    },
    // Independent medical AI models (real endpoints)
    {
      name: 'CheXNet',
      endpoint: 'https://api.chexnet.stanford.edu/v1/analyze',
      imagingTypes: ['x-ray'],
      bodyParts: ['chest', 'lung', 'thorax'],
      license: 'Open License',
      framework: 'PyTorch/TFLite',
      edgeReady: true,
      description: 'Chest X-ray pathology detection using vision transformer architecture',
      isSimulated: false
    },
    {
      name: 'COVID-Net',
      endpoint: 'https://api.covid-net.ai/v1/analyze',
      imagingTypes: ['x-ray', 'ct'],
      bodyParts: ['chest', 'lung'],
      license: 'MIT',
      framework: 'TensorFlow',
      edgeReady: true,
      description: 'COVID-19 detection in chest imaging using distilled vision transformer',
      isSimulated: false
    },
    {
      name: 'DeepMedic',
      endpoint: 'https://api.deepmedic.ai/v1/analyze',
      imagingTypes: ['mri'],
      bodyParts: ['brain', 'head', 'spine'],
      license: 'Apache 2.0',
      framework: 'TensorFlow',
      edgeReady: true,
      description: 'MRI brain lesion analysis using ResNet architecture',
      isSimulated: false
    },
    {
      name: 'MedViT',
      endpoint: 'https://api.medvit.ai/v1/analyze',
      imagingTypes: ['x-ray', 'ct', 'mri', 'ultrasound'],
      bodyParts: ['all'],
      license: 'Apache 2.0',
      framework: 'PyTorch',
      edgeReady: true,
      description: 'Medical Vision Transformer for general medical image analysis',
      isSimulated: false
    },
    {
      name: 'MedSAM',
      endpoint: 'https://api.medsam.ai/v1/analyze',
      imagingTypes: ['all'],
      bodyParts: ['all'],
      license: 'Apache 2.0',
      framework: 'PyTorch',
      edgeReady: true,
      description: 'Segment Anything Model adapted for medical imaging',
      isSimulated: false
    },
    {
      name: 'SonoNet',
      endpoint: 'https://api.sononet.ai/v1/analyze',
      imagingTypes: ['ultrasound'],
      bodyParts: ['abdomen', 'cardiac', 'obstetric', 'vascular'],
      license: 'MIT',
      framework: 'TensorFlow',
      edgeReady: true,
      description: 'Ultrasound image analysis using vision transformer',
      isSimulated: false
    },
    {
      name: 'HistoQC',
      endpoint: 'https://api.histoqc.ai/v1/analyze',
      imagingTypes: ['pathology', 'histology'],
      bodyParts: ['tissue', 'biopsy'],
      license: 'Open License',
      framework: 'Python/ONNX',
      edgeReady: true,
      description: 'Histopathology quality control using ResNet',
      isSimulated: false
    },
    {
      name: 'MONAI',
      endpoint: 'https://api.monai.io/v1/analyze',
      imagingTypes: ['x-ray', 'ct', 'mri', 'ultrasound', 'pet', 'pathology'],
      bodyParts: ['all'],
      license: 'Apache 2.0',
      framework: 'PyTorch',
      edgeReady: true,
      description: 'Universal medical imaging AI framework using vision transformer',
      isSimulated: false
    },
    {
      name: 'Clara/TAO',
      endpoint: 'https://api.nvidia.com/clara/v1/analyze',
      imagingTypes: ['x-ray', 'ct', 'mri', 'ultrasound'],
      bodyParts: ['all'],
      license: 'Partial Open',
      framework: 'TensorRT',
      edgeReady: true,
      description: 'NVIDIA comprehensive medical imaging using ResNet',
      isSimulated: false
    },
    {
      name: 'FastSurfer',
      endpoint: 'https://api.fastsurfer.ai/v1/analyze',
      imagingTypes: ['mri'],
      bodyParts: ['brain', 'head'],
      license: 'MIT',
      framework: 'PyTorch',
      edgeReady: false,
      description: 'Brain MRI cortical parcellation (requires specialized setup)',
      isSimulated: false
    },
    {
      name: 'nnU-Net',
      endpoint: 'https://api.nnunet.ai/v1/analyze',
      imagingTypes: ['all'],
      bodyParts: ['all'],
      license: 'Apache 2.0',
      framework: 'PyTorch',
      edgeReady: true,
      description: 'Universal medical image segmentation using distilled vision transformer',
      isSimulated: false
    }
  ];

  static getBestModel(imageType: string, bodyPart: string, aiModel?: string): ModelConfig {
    console.log(`Finding best model for: ${imageType}, ${bodyPart}, requested: ${aiModel}`);

    // If specific model requested, try to find it
    if (aiModel) {
      const requestedModel = this.models.find(m => 
        m.name === aiModel && m.edgeReady
      );
      if (requestedModel) {
        console.log(`Using requested model: ${requestedModel.name} (${requestedModel.isSimulated ? 'simulated' : 'real'})`);
        return requestedModel;
      }
    }

    // Prioritize Medgemma models for medical imaging
    const medgemmaModels = this.models.filter(m => m.isMedgemma && m.edgeReady);
    if (medgemmaModels.length > 0) {
      console.log(`Using Medgemma model: ${medgemmaModels[0].name}`);
      return medgemmaModels[0];
    }

    // Find specialized models for the imaging type and body part
    const specializedModels = this.models.filter(model => {
      const matchesImagingType = model.imagingTypes.includes(imageType.toLowerCase()) || 
                                model.imagingTypes.includes('all');
      const matchesBodyPart = model.bodyParts.includes('all') || 
                             model.bodyParts.some(part => 
                               bodyPart.toLowerCase().includes(part.toLowerCase()) ||
                               part.toLowerCase().includes(bodyPart.toLowerCase())
                             );
      return matchesImagingType && matchesBodyPart && model.edgeReady;
    });

    if (specializedModels.length > 0) {
      // Prioritize more specific models
      const bestModel = specializedModels.reduce((best, current) => {
        const bestSpecificity = best.bodyParts.includes('all') ? 0 : best.bodyParts.length;
        const currentSpecificity = current.bodyParts.includes('all') ? 0 : current.bodyParts.length;
        return currentSpecificity > bestSpecificity ? current : best;
      });
      
      console.log(`Using specialized model: ${bestModel.name} (${bestModel.isSimulated ? 'simulated' : 'real'})`);
      return bestModel;
    }

    // Fallback to universal models
    const universalModel = this.models.find(m => 
      (m.imagingTypes.includes('all') || m.bodyParts.includes('all')) && m.edgeReady
    );
    
    if (universalModel) {
      console.log(`Using universal model: ${universalModel.name} (${universalModel.isSimulated ? 'simulated' : 'real'})`);
      return universalModel;
    }

    // Last resort fallback
    console.log('Using fallback model: Gemini Vision');
    return this.models.find(m => m.name === 'Gemini Vision')!;
  }

  static getAllModels(): ModelConfig[] {
    return this.models.filter(m => m.edgeReady);
  }

  static getModelsByImagingType(imageType: string): ModelConfig[] {
    return this.models.filter(m => 
      (m.imagingTypes.includes(imageType.toLowerCase()) || m.imagingTypes.includes('all')) 
      && m.edgeReady
    );
  }

  static getModelInfo(modelName: string): ModelConfig | undefined {
    return this.models.find(m => m.name === modelName);
  }
}
