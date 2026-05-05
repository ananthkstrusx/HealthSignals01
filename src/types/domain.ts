export type DomainStatus = 'pending' | 'verifying' | 'verified' | 'failed';
export type VerificationMethod = 'TXT' | 'CNAME' | 'FILE';

export interface OrganizationDomain {
  id: string;
  organization_id: string;
  domain: string;
  verification_token: string;
  verification_method: VerificationMethod;
  status: DomainStatus;
  verified_at: string | null;
  last_check_at: string | null;
  failure_reason: string | null;
  created_at: string;
  updated_at: string;
}

export interface DomainVerificationInstructions {
  recordType: string;
  recordName: string;
  recordValue: string;
  description: string;
}
