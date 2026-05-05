
export type EMRProviderType = 'epic' | 'cerner' | 'allscripts' | 'meditech' | 'athenahealth' | 'nextgen' | 'eclinicalworks' | 'abha' | 'other';

export interface EMRIntegrationInfo {
  id: string;
  name: string;
  type: EMRProviderType;
  logo: string;
  description: string;
  apiDocUrl?: string;
  supportUrl?: string;
  capabilities: string[];
  authType: 'oauth' | 'api_key' | 'credentials' | 'none';
  apiSettings?: {
    fields: {
      name: string;
      key: string;
      type: 'text' | 'password' | 'url' | 'email';
      required: boolean;
      placeholder?: string;
      description?: string;
    }[];
  };
}

export interface UserEMRIntegration {
  id: string;
  user_id: string;
  provider_name: string;
  provider_type: EMRProviderType;
  is_connected: boolean;
  connection_details: Record<string, any>;
  credentials: Record<string, any>;
  api_settings: Record<string, any>;
  last_sync_at?: string;
  created_at: string;
  updated_at: string;
}

export interface EMRConnectionResult {
  success: boolean;
  message: string;
  data?: any;
}
