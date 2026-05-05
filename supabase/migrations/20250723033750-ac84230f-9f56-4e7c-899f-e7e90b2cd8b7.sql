
-- Create enhanced cognitive assessment questions table with multilingual support
CREATE TABLE IF NOT EXISTS public.cognitive_assessment_questions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  question_key TEXT NOT NULL UNIQUE,
  question_type TEXT NOT NULL CHECK (question_type IN ('text', 'audio', 'video', 'gaze', 'multimodal')),
  cognitive_domain TEXT NOT NULL CHECK (cognitive_domain IN ('memory', 'attention', 'language', 'reasoning', 'visuospatial', 'executive')),
  difficulty_level INTEGER NOT NULL CHECK (difficulty_level >= 1 AND difficulty_level <= 10),
  question_text JSONB NOT NULL DEFAULT '{}', -- Multilingual question text
  instructions JSONB NOT NULL DEFAULT '{}', -- Multilingual instructions
  expected_response_type TEXT NOT NULL CHECK (expected_response_type IN ('text', 'audio', 'video', 'file_upload', 'interaction')),
  scoring_criteria JSONB NOT NULL DEFAULT '{}',
  time_limit_seconds INTEGER DEFAULT 300,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user assessment sessions table
CREATE TABLE IF NOT EXISTS public.user_assessment_sessions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  session_name TEXT NOT NULL DEFAULT 'Cognitive Assessment',
  selected_language TEXT NOT NULL DEFAULT 'en',
  assessment_type TEXT NOT NULL DEFAULT 'comprehensive',
  session_status TEXT NOT NULL DEFAULT 'active' CHECK (session_status IN ('active', 'completed', 'abandoned')),
  consent_given BOOLEAN DEFAULT false,
  consent_timestamp TIMESTAMP WITH TIME ZONE,
  data_retention_preference TEXT DEFAULT 'delete_after_analysis' CHECK (data_retention_preference IN ('delete_after_analysis', 'retain_for_research', 'retain_indefinitely')),
  regional_compliance JSONB NOT NULL DEFAULT '{}',
  questions_answered JSONB NOT NULL DEFAULT '[]',
  current_question_index INTEGER DEFAULT 0,
  total_questions INTEGER DEFAULT 0,
  uploaded_files JSONB NOT NULL DEFAULT '{}',
  session_metadata JSONB NOT NULL DEFAULT '{}',
  started_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create multimodal assessment results table
CREATE TABLE IF NOT EXISTS public.multimodal_assessment_results (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  session_id UUID NOT NULL REFERENCES public.user_assessment_sessions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  question_id UUID NOT NULL REFERENCES public.cognitive_assessment_questions(id),
  response_data JSONB NOT NULL DEFAULT '{}',
  file_uploads JSONB NOT NULL DEFAULT '{}',
  analysis_results JSONB NOT NULL DEFAULT '{}',
  ai_scores JSONB NOT NULL DEFAULT '{}',
  processing_metadata JSONB NOT NULL DEFAULT '{}',
  confidence_scores JSONB NOT NULL DEFAULT '{}',
  multimodal_fusion_score NUMERIC,
  response_time_ms INTEGER,
  is_processed BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create elderly agents table for enhanced cognitive assistance
CREATE TABLE IF NOT EXISTS public.elderly_agents (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  agent_name TEXT NOT NULL,
  agent_type TEXT NOT NULL CHECK (agent_type IN ('cognitive_assistant', 'memory_coach', 'attention_trainer', 'language_helper')),
  agent_config JSONB NOT NULL DEFAULT '{}',
  language_preference TEXT NOT NULL DEFAULT 'en',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Add RLS policies for cognitive assessment questions
ALTER TABLE public.cognitive_assessment_questions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view active cognitive questions"
  ON public.cognitive_assessment_questions
  FOR SELECT
  USING (is_active = true);

-- Add RLS policies for user assessment sessions
ALTER TABLE public.user_assessment_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own assessment sessions"
  ON public.user_assessment_sessions
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add RLS policies for multimodal assessment results
ALTER TABLE public.multimodal_assessment_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own assessment results"
  ON public.multimodal_assessment_results
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own assessment results"
  ON public.multimodal_assessment_results
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Add RLS policies for elderly agents
ALTER TABLE public.elderly_agents ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their own elderly agents"
  ON public.elderly_agents
  FOR ALL
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Add update triggers
CREATE OR REPLACE FUNCTION public.update_cognitive_assessment_questions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_cognitive_assessment_questions_updated_at
    BEFORE UPDATE ON public.cognitive_assessment_questions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_cognitive_assessment_questions_updated_at();

CREATE OR REPLACE FUNCTION public.update_user_assessment_sessions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_user_assessment_sessions_updated_at
    BEFORE UPDATE ON public.user_assessment_sessions
    FOR EACH ROW
    EXECUTE FUNCTION public.update_user_assessment_sessions_updated_at();

CREATE OR REPLACE FUNCTION public.update_multimodal_assessment_results_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_multimodal_assessment_results_updated_at
    BEFORE UPDATE ON public.multimodal_assessment_results
    FOR EACH ROW
    EXECUTE FUNCTION public.update_multimodal_assessment_results_updated_at();

CREATE OR REPLACE FUNCTION public.update_elderly_agents_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_elderly_agents_updated_at
    BEFORE UPDATE ON public.elderly_agents
    FOR EACH ROW
    EXECUTE FUNCTION public.update_elderly_agents_updated_at();

-- Insert sample multilingual cognitive assessment questions
INSERT INTO public.cognitive_assessment_questions (question_key, question_type, cognitive_domain, difficulty_level, question_text, instructions, expected_response_type, scoring_criteria, time_limit_seconds) VALUES
('word_recall_story', 'audio', 'memory', 3, 
 '{"en": "Listen to this short story and then record yourself recalling as much as you can remember.", "hi": "इस छोटी कहानी को सुनें और फिर अपने आप को रिकॉर्ड करें कि आप कितना याद कर सकते हैं।", "ta": "இந்த சிறு கதையைக் கேட்டு, நீங்கள் நினைவில் வைத்திருக்கும் அனைத்தையும் நினைவுகூர்ந்து பதிவு செய்யுங்கள்.", "ar": "استمع إلى هذه القصة القصيرة ثم سجل نفسك وأنت تتذكر أكبر قدر ممكن.", "ms": "Dengar cerita pendek ini dan kemudian rakam diri anda mengingat sebanyak yang anda boleh ingat.", "zh": "听这个短篇故事，然后录制你自己回忆尽可能多的内容。"}',
 '{"en": "You will hear a story. Listen carefully and then record your voice recalling the story.", "hi": "आपको एक कहानी सुनाई जाएगी। ध्यान से सुनें और फिर कहानी को याद करते हुए अपनी आवाज़ रिकॉर्ड करें।", "ta": "நீங்கள் ஒரு கதையைக் கேட்பீர்கள். கவனமாகக் கேட்டு, பின்னர் கதையை நினைவுகூர்ந்து உங்கள் குரலைப் பதிவு செய்யுங்கள்.", "ar": "ستسمع قصة. استمع بعناية ثم سجل صوتك وأنت تتذكر القصة.", "ms": "Anda akan mendengar sebuah cerita. Dengar dengan teliti dan kemudian rakam suara anda mengingat cerita tersebut.", "zh": "你将听到一个故事。仔细听，然后录制你的声音回忆这个故事。"}',
 'audio', '{"accuracy": 0.4, "completeness": 0.3, "fluency": 0.3}', 180),

('category_fluency_animals', 'audio', 'language', 2,
 '{"en": "Name as many animals as you can think of in 60 seconds. Record your voice.", "hi": "60 सेकंड में जितने जानवरों के नाम आप सोच सकते हैं उनके नाम बताएं। अपनी आवाज़ रिकॉर्ड करें।", "ta": "60 விநாடிகளில் நீங்கள் நினைக்கும் விலங்குகளின் பெயர்களை சொல்லுங்கள். உங்கள் குரலைப் பதிவு செய்யுங்கள்.", "ar": "اذكر أكبر عدد من الحيوانات التي يمكنك التفكير فيها في 60 ثانية. سجل صوتك.", "ms": "Namakan sebanyak mungkin haiwan yang anda boleh fikirkan dalam 60 saat. Rakam suara anda.", "zh": "在60秒内说出你能想到的尽可能多的动物名称。录制你的声音。"}',
 '{"en": "Think of animal names and say them aloud. Try to name as many as possible.", "hi": "जानवरों के नाम सोचें और उन्हें जोर से बोलें। जितना हो सके उतने नाम बताने की कोशिश करें।", "ta": "விலங்குகளின் பெயர்களை நினைத்து உரத்த குரலில் சொல்லுங்கள். முடிந்தவரை பல பெயர்களைச் சொல்ல முயற்சி செய்யுங்கள்.", "ar": "فكر في أسماء الحيوانات وقلها بصوت عالٍ. حاول أن تذكر أكبر عدد ممكن.", "ms": "Fikirkan nama-nama haiwan dan sebut dengan kuat. Cuba untuk menyebut sebanyak mungkin.", "zh": "想想动物的名字并大声说出来。尽量说出尽可能多的名字。"}',
 'audio', '{"count": 0.5, "uniqueness": 0.3, "fluency": 0.2}', 60),

('facial_emotion_weekend', 'video', 'executive', 4,
 '{"en": "Record a 30-second video telling us about your last weekend. Express your emotions naturally.", "hi": "अपने पिछले सप्ताहांत के बारे में 30 सेकंड का वीडियो रिकॉर्ड करें। अपनी भावनाओं को स्वाभाविक रूप से व्यक्त करें।", "ta": "உங்கள் கடந்த வாரயிறுதியைப் பற்றி 30 வினாடி வீடியோ பதிவு செய்யுங்கள். உங்கள் உணர்ச்சிகளை இயற்கையாக வெளிப்படுத்துங்கள்.", "ar": "سجل فيديو مدته 30 ثانية تخبرنا فيه عن عطلة نهاية الأسبوع الماضية. عبر عن مشاعرك بشكل طبيعي.", "ms": "Rakam video 30 saat menceritakan tentang hujung minggu lepas anda. Luahkan emosi anda secara semula jadi.", "zh": "录制一个30秒的视频，告诉我们你上个周末的情况。自然地表达你的情感。"}',
 '{"en": "Look at the camera and speak naturally about your weekend activities and feelings.", "hi": "कैमरे को देखें और अपनी सप्ताहांत की गतिविधियों और भावनाओं के बारे में स्वाभाविक रूप से बात करें।", "ta": "கேமராவைப் பார்த்து, உங்கள் வாரயிறுதி நடவடிக்கைகள் மற்றும் உணர்வுகளைப் பற்றி இயற்கையாகப் பேசுங்கள்.", "ar": "انظر إلى الكاميرا وتحدث بشكل طبيعي عن أنشطة عطلة نهاية الأسبوع ومشاعرك.", "ms": "Lihat ke kamera dan berkata secara semula jadi tentang aktiviti hujung minggu dan perasaan anda.", "zh": "看着摄像头，自然地谈论你的周末活动和感受。"}',
 'video', '{"facial_expression": 0.4, "speech_clarity": 0.3, "emotional_coherence": 0.3}', 30),

('eye_tracking_follow', 'gaze', 'attention', 3,
 '{"en": "Upload a video of yourself following the moving object on screen with your eyes.", "hi": "स्क्रीन पर गतिशील वस्तु का अपनी आंखों से अनुसरण करते हुए अपना वीडियो अपलोड करें।", "ta": "திரையில் நகரும் பொருளை உங்கள் கண்களால் பின்தொடர்ந்து உங்கள் வீடியோவை பதிவேற்றுங்கள்.", "ar": "ارفع فيديو لنفسك وأنت تتبع الكائن المتحرك على الشاشة بعينيك.", "ms": "Muat naik video diri anda mengikuti objek bergerak di skrin dengan mata anda.", "zh": "上传你用眼睛跟踪屏幕上移动物体的视频。"}',
 '{"en": "Follow the moving dot with your eyes. Keep your head still and only move your eyes.", "hi": "गतिशील बिंदु का अपनी आंखों से अनुसरण करें। अपना सिर स्थिर रखें और केवल अपनी आंखें हिलाएं।", "ta": "நகரும் புள்ளியை உங்கள் கண்களால் பின்தொடருங்கள். உங்கள் தலையை அசைக்காமல் கண்களை மட்டும் நகர்த்துங்கள்.", "ar": "اتبع النقطة المتحركة بعينيك. احتفظ برأسك ثابتًا وحرك عينيك فقط.", "ms": "Ikuti titik yang bergerak dengan mata anda. Pastikan kepala anda tidak bergerak dan hanya gerakkan mata anda.", "zh": "用你的眼睛跟踪移动的点。保持头部静止，只移动你的眼睛。"}',
 'video', '{"tracking_accuracy": 0.5, "smooth_pursuit": 0.3, "fixation_stability": 0.2}', 120);
