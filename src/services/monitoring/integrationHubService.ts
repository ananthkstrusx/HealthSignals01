
import { supabase } from '@/integrations/supabase/client';

export interface IntegrationAdapter {
  id: string;
  name: string;
  category: 'device' | 'ems' | 'emr' | 'messaging' | 'ai' | 'ventilator' | 'infusion' | 'lab' | 'bed' | 'identity';
  status: 'connected' | 'disconnected' | 'degraded';
  last_heartbeat: string | null;
  events_today: number;
  protocol: string;
  api_endpoint: string | null;
  auth_type: string | null;
  created_by: string | null;
  created_at: string | null;
  updated_at: string | null;
}

export interface AdapterSecret {
  id: string;
  adapter_id: string;
  secret_key: string;
  secret_value: string;
  created_at: string | null;
}

// Fetch all adapters
export async function fetchAdapters(): Promise<IntegrationAdapter[]> {
  const { data, error } = await supabase
    .from('integration_adapters')
    .select('*')
    .order('category', { ascending: true })
    .order('name', { ascending: true });

  if (error) throw error;
  return (data || []) as unknown as IntegrationAdapter[];
}

// Create a new adapter
export async function createAdapter(adapter: {
  name: string;
  category: string;
  protocol: string;
  api_endpoint?: string;
  auth_type?: string;
}): Promise<IntegrationAdapter> {
  const { data: userData } = await supabase.auth.getUser();
  const { data, error } = await supabase
    .from('integration_adapters')
    .insert({
      name: adapter.name.trim(),
      category: adapter.category,
      protocol: adapter.protocol.trim(),
      api_endpoint: adapter.api_endpoint?.trim() || null,
      auth_type: adapter.auth_type || 'none',
      created_by: userData?.user?.id || null,
    })
    .select()
    .single();

  if (error) throw error;
  return data as unknown as IntegrationAdapter;
}

// Update an adapter
export async function updateAdapter(id: string, updates: Partial<{
  name: string;
  category: string;
  protocol: string;
  api_endpoint: string | null;
  auth_type: string;
  status: string;
}>): Promise<IntegrationAdapter> {
  const { data, error } = await supabase
    .from('integration_adapters')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data as unknown as IntegrationAdapter;
}

// Delete an adapter
export async function deleteAdapter(id: string): Promise<void> {
  const { error } = await supabase
    .from('integration_adapters')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// Fetch secrets for an adapter — SECURITY FIX: never return secret_value to client
export async function fetchAdapterSecrets(adapterId: string): Promise<AdapterSecret[]> {
  const { data, error } = await supabase
    .from('integration_adapter_secrets')
    .select('id, adapter_id, secret_key, created_at, updated_at')
    .eq('adapter_id', adapterId);

  if (error) throw error;
  // Return with masked secret_value so UI can show key names without exposing values
  return ((data || []) as unknown as AdapterSecret[]).map(s => ({
    ...s,
    secret_value: '••••••••'
  }));
}

// Upsert a secret
export async function upsertAdapterSecret(adapterId: string, secretKey: string, secretValue: string): Promise<void> {
  const { error } = await supabase
    .from('integration_adapter_secrets')
    .upsert(
      { adapter_id: adapterId, secret_key: secretKey.trim(), secret_value: secretValue },
      { onConflict: 'adapter_id,secret_key' }
    );

  if (error) throw error;
}

// Delete a secret
export async function deleteAdapterSecret(secretId: string): Promise<void> {
  const { error } = await supabase
    .from('integration_adapter_secrets')
    .delete()
    .eq('id', secretId);

  if (error) throw error;
}
