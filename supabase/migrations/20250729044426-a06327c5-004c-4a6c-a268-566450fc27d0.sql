
-- Create tables for neuropsychiatry LLM orchestration system

-- Table to track orchestration sessions
CREATE TABLE neuropsych_llm_orchestration_sessions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    patient_id UUID,
    session_type TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    input_data JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store individual LLM configurations
CREATE TABLE neuropsych_llm_model_configs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name TEXT NOT NULL,
    model_type TEXT NOT NULL, -- 'medalpaca', 'phi4', 'gemma', 'medflamingo'
    config_data JSONB NOT NULL,
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store responses from each LLM
CREATE TABLE neuropsych_llm_responses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES neuropsych_llm_orchestration_sessions(id) ON DELETE CASCADE,
    model_type TEXT NOT NULL,
    input_data JSONB,
    response_data JSONB,
    confidence_score FLOAT,
    processing_time_ms INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store synchronized results from orchestration
CREATE TABLE neuropsych_llm_fusion_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    session_id UUID REFERENCES neuropsych_llm_orchestration_sessions(id) ON DELETE CASCADE,
    fused_response JSONB,
    escalation_flags JSONB,
    clinical_recommendations JSONB,
    confidence_score FLOAT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to store fine-tuning training data
CREATE TABLE neuropsych_llm_training_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_type TEXT NOT NULL,
    input_text TEXT NOT NULL,
    expected_output TEXT NOT NULL,
    metadata JSONB,
    is_validated BOOLEAN DEFAULT false,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Table to track model performance metrics
CREATE TABLE neuropsych_llm_model_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_type TEXT NOT NULL,
    metric_type TEXT NOT NULL, -- 'accuracy', 'response_time', 'confidence', etc.
    metric_value FLOAT NOT NULL,
    evaluation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT
);

-- Enable RLS on all tables
ALTER TABLE neuropsych_llm_orchestration_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE neuropsych_llm_model_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE neuropsych_llm_responses ENABLE ROW LEVEL SECURITY;
ALTER TABLE neuropsych_llm_fusion_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE neuropsych_llm_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE neuropsych_llm_model_metrics ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can manage their own sessions" ON neuropsych_llm_orchestration_sessions
    FOR ALL USING (auth.uid() = user_id);

CREATE POLICY "Authorized users can manage configs" ON neuropsych_llm_model_configs
    FOR ALL USING (auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai'));

CREATE POLICY "Users can view responses for their sessions" ON neuropsych_llm_responses
    FOR SELECT USING (
        session_id IN (
            SELECT id FROM neuropsych_llm_orchestration_sessions WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Users can view fusion results for their sessions" ON neuropsych_llm_fusion_results
    FOR SELECT USING (
        session_id IN (
            SELECT id FROM neuropsych_llm_orchestration_sessions WHERE user_id = auth.uid()
        )
    );

CREATE POLICY "Authorized users can manage training data" ON neuropsych_llm_training_data
    FOR ALL USING (auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai'));

CREATE POLICY "Authorized users can view metrics" ON neuropsych_llm_model_metrics
    FOR SELECT USING (auth.jwt() ->> 'email' IN ('asubramanian@trustr.ai', 'asubramanian@forecura.ai'));

-- Create indexes for better performance
CREATE INDEX idx_orchestration_sessions_user_id ON neuropsych_llm_orchestration_sessions(user_id);
CREATE INDEX idx_orchestration_sessions_status ON neuropsych_llm_orchestration_sessions(status);
CREATE INDEX idx_llm_responses_session_id ON neuropsych_llm_responses(session_id);
CREATE INDEX idx_llm_responses_model_type ON neuropsych_llm_responses(model_type);
CREATE INDEX idx_fusion_results_session_id ON neuropsych_llm_fusion_results(session_id);
CREATE INDEX idx_training_data_model_type ON neuropsych_llm_training_data(model_type);
CREATE INDEX idx_model_metrics_type ON neuropsych_llm_model_metrics(model_type);
