
-- Create table for synthetic imaging training data
CREATE TABLE public.synthetic_imaging_training_data (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  image_type TEXT NOT NULL CHECK (image_type IN ('chest_xray', 'brain_mri', 'brain_ct', 'ultrasound', 'endoscopy', 'neuroimaging')),
  condition_type TEXT NOT NULL CHECK (condition_type IN ('pneumonia', 'tumor_segmentation', 'thyroid_detection', 'polyp_detection', 'alzheimer_detection')),
  ethnicity TEXT NOT NULL CHECK (ethnicity IN ('caucasian', 'african', 'asian', 'hispanic', 'middle_eastern', 'mixed')),
  synthetic_image_url TEXT,
  ground_truth_mask JSONB,
  annotations JSONB NOT NULL DEFAULT '{}',
  confidence_score NUMERIC DEFAULT 0.95,
  training_metadata JSONB NOT NULL DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.synthetic_imaging_training_data ENABLE ROW LEVEL SECURITY;

-- Create RLS policies for imaging training data
CREATE POLICY "Users can view all synthetic imaging training data" 
  ON public.synthetic_imaging_training_data 
  FOR SELECT 
  USING (true);

CREATE POLICY "Super users can manage synthetic imaging training data" 
  ON public.synthetic_imaging_training_data 
  FOR ALL 
  USING (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'super_user'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.profiles 
      WHERE id = auth.uid() 
      AND role = 'super_user'
    )
  );

-- Create updated_at trigger for imaging training data
CREATE OR REPLACE FUNCTION public.update_synthetic_imaging_training_data_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_synthetic_imaging_training_data_updated_at
  BEFORE UPDATE ON public.synthetic_imaging_training_data
  FOR EACH ROW
  EXECUTE FUNCTION public.update_synthetic_imaging_training_data_updated_at();

-- Insert sample synthetic imaging data
INSERT INTO public.synthetic_imaging_training_data (user_id, image_type, condition_type, ethnicity, synthetic_image_url, ground_truth_mask, annotations, training_metadata) 
VALUES 
-- Chest X-ray Pneumonia samples
(gen_random_uuid(), 'chest_xray', 'pneumonia', 'caucasian', '/synthetic/chest_xray_pneumonia_caucasian_001.jpg', 
 '{"pneumonia_regions": [{"x": 150, "y": 200, "width": 100, "height": 80}]}',
 '{"severity": "moderate", "location": "right_lower_lobe"}',
 '{"generated_by": "GAN_v2", "dataset": "synthetic_pneumonia", "quality_score": 0.92}'),

(gen_random_uuid(), 'chest_xray', 'pneumonia', 'african', '/synthetic/chest_xray_pneumonia_african_001.jpg',
 '{"pneumonia_regions": [{"x": 120, "y": 180, "width": 90, "height": 75}]}',
 '{"severity": "mild", "location": "left_upper_lobe"}',
 '{"generated_by": "GAN_v2", "dataset": "synthetic_pneumonia", "quality_score": 0.89}'),

-- Brain MRI samples
(gen_random_uuid(), 'brain_mri', 'tumor_segmentation', 'asian', '/synthetic/brain_mri_tumor_asian_001.jpg',
 '{"tumor_regions": [{"x": 200, "y": 150, "width": 60, "height": 45}]}',
 '{"tumor_type": "glioblastoma", "grade": "IV"}',
 '{"generated_by": "StyleGAN3", "dataset": "synthetic_brain_tumors", "quality_score": 0.94}'),

-- Brain CT samples
(gen_random_uuid(), 'brain_ct', 'tumor_segmentation', 'hispanic', '/synthetic/brain_ct_tumor_hispanic_001.jpg',
 '{"tumor_regions": [{"x": 180, "y": 160, "width": 70, "height": 55}]}',
 '{"tumor_type": "meningioma", "grade": "II"}',
 '{"generated_by": "DCGAN", "dataset": "synthetic_brain_ct", "quality_score": 0.87}'),

-- Ultrasound samples
(gen_random_uuid(), 'ultrasound', 'thyroid_detection', 'middle_eastern', '/synthetic/ultrasound_thyroid_middle_eastern_001.jpg',
 '{"thyroid_regions": [{"x": 100, "y": 120, "width": 80, "height": 60}]}',
 '{"nodule_size": "15mm", "echogenicity": "hypoechoic"}',
 '{"generated_by": "Pix2Pix", "dataset": "synthetic_thyroid", "quality_score": 0.91}'),

-- Endoscopy samples
(gen_random_uuid(), 'endoscopy', 'polyp_detection', 'mixed', '/synthetic/endoscopy_polyp_mixed_001.jpg',
 '{"polyp_regions": [{"x": 250, "y": 200, "width": 40, "height": 35}]}',
 '{"polyp_type": "adenomatous", "size": "8mm"}',
 '{"generated_by": "CycleGAN", "dataset": "synthetic_polyps", "quality_score": 0.88}'),

-- Neuroimaging samples
(gen_random_uuid(), 'neuroimaging', 'alzheimer_detection', 'caucasian', '/synthetic/neuroimaging_alzheimer_caucasian_001.jpg',
 '{"atrophy_regions": [{"x": 160, "y": 140, "width": 120, "height": 100}]}',
 '{"stage": "mild_cognitive_impairment", "amyloid_burden": "moderate"}',
 '{"generated_by": "VAE-GAN", "dataset": "synthetic_alzheimer", "quality_score": 0.93}');
