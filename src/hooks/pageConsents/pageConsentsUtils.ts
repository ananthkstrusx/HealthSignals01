
import { PageConsent } from './types';

export const hasValidConsent = (
  pageConsents: PageConsent[],
  medicalTeamMemberId: string,
  pageKey: string
): boolean => {
  const consent = pageConsents.find(
    c => c.medical_team_member_id === medicalTeamMemberId && c.page_key === pageKey
  );
  
  if (!consent || !consent.granted || consent.revoked_at) {
    return false;
  }

  // Check if consent has expired
  if (consent.expires_at && new Date(consent.expires_at) < new Date()) {
    return false;
  }

  return true;
};

export const updateConsentInList = (
  prevConsents: PageConsent[],
  newConsent: PageConsent,
  medicalTeamMemberId: string,
  pageKey: string
): PageConsent[] => {
  const existing = prevConsents.find(
    c => c.medical_team_member_id === medicalTeamMemberId && c.page_key === pageKey
  );
  
  if (existing) {
    return prevConsents.map(c => c.id === existing.id ? newConsent : c);
  }
  
  return [...prevConsents, newConsent];
};
