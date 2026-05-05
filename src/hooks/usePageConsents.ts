
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { ApplicationPage, PageConsent } from './pageConsents/types';
import {
  fetchApplicationPages,
  fetchPageConsents,
  upsertPageConsent,
} from './pageConsents/pageConsentsService';
import { hasValidConsent, updateConsentInList } from './pageConsents/pageConsentsUtils';
import { usePageConsentsToasts } from './pageConsents/pageConsentsToasts';

export const usePageConsents = () => {
  const { user } = useAuth();
  const { showConsentGrantedToast, showConsentRevokedToast, showErrorToast } = usePageConsentsToasts();
  const [applicationPages, setApplicationPages] = useState<ApplicationPage[]>([]);
  const [pageConsents, setPageConsents] = useState<PageConsent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadApplicationPages = useCallback(async () => {
    try {
      const pages = await fetchApplicationPages();
      setApplicationPages(pages);
    } catch (err) {
      console.error('Error fetching application pages:', err);
      setError('Failed to load application pages');
    }
  }, []);

  const loadPageConsents = useCallback(async () => {
    if (!user) return;

    try {
      const consents = await fetchPageConsents(user.id);
      setPageConsents(consents);
    } catch (err) {
      console.error('Error fetching page consents:', err);
      setError('Failed to load page consents');
    }
  }, [user]);

  const grantPageConsent = useCallback(async (
    medicalTeamMemberId: string,
    pageKey: string,
    notes?: string,
    expiresAt?: string
  ) => {
    if (!user) return;

    try {
      const newConsent = await upsertPageConsent(
        user.id,
        medicalTeamMemberId,
        pageKey,
        true,
        notes,
        expiresAt
      );

      setPageConsents(prev => updateConsentInList(prev, newConsent, medicalTeamMemberId, pageKey));
      showConsentGrantedToast();
    } catch (err) {
      console.error('Error granting consent:', err);
      showErrorToast('grant');
    }
  }, [user, showConsentGrantedToast, showErrorToast]);

  const revokePageConsent = useCallback(async (
    medicalTeamMemberId: string,
    pageKey: string
  ) => {
    if (!user) return;

    try {
      const updatedConsent = await upsertPageConsent(
        user.id,
        medicalTeamMemberId,
        pageKey,
        false,
        undefined,
        undefined,
        new Date().toISOString()
      );

      setPageConsents(prev => updateConsentInList(prev, updatedConsent, medicalTeamMemberId, pageKey));
      showConsentRevokedToast();
    } catch (err) {
      console.error('Error revoking consent:', err);
      showErrorToast('revoke');
    }
  }, [user, showConsentRevokedToast, showErrorToast]);

  const hasConsent = useCallback((medicalTeamMemberId: string, pageKey: string): boolean => {
    return hasValidConsent(pageConsents, medicalTeamMemberId, pageKey);
  }, [pageConsents]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      setError(null);
      
      await Promise.all([
        loadApplicationPages(),
        loadPageConsents(),
      ]);
      
      setLoading(false);
    };

    loadData();
  }, [loadApplicationPages, loadPageConsents]);

  return {
    applicationPages,
    pageConsents,
    loading,
    error,
    grantPageConsent,
    revokePageConsent,
    hasConsent,
    refetchPages: loadApplicationPages,
    refetchConsents: loadPageConsents,
  };
};

// Re-export types for convenience
export type { ApplicationPage, PageConsent } from './pageConsents/types';
