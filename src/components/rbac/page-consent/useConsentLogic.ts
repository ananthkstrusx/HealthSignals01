
import { useState } from 'react';
import { usePageConsents, ApplicationPage } from '@/hooks/usePageConsents';
import { useMedicalTeams } from '@/hooks/useMedicalTeams';

export const useConsentLogic = () => {
  const { applicationPages, pageConsents, loading, grantPageConsent, revokePageConsent, hasConsent } = usePageConsents();
  const { teams } = useMedicalTeams();
  const [selectedTeamMember, setSelectedTeamMember] = useState<string>('');
  const [consentNotes, setConsentNotes] = useState('');
  const [expiryDate, setExpiryDate] = useState('');
  const [showConsentDialog, setShowConsentDialog] = useState(false);
  const [selectedPage, setSelectedPage] = useState<string>('');

  // Group pages by category
  const pagesByCategory = applicationPages.reduce((acc, page) => {
    if (!acc[page.category]) {
      acc[page.category] = [];
    }
    acc[page.category].push(page);
    return acc;
  }, {} as Record<string, ApplicationPage[]>);

  const handleConsentChange = async (
    teamMemberId: string,
    pageKey: string,
    granted: boolean
  ) => {
    if (granted) {
      setSelectedTeamMember(teamMemberId);
      setSelectedPage(pageKey);
      setShowConsentDialog(true);
    } else {
      await revokePageConsent(teamMemberId, pageKey);
    }
  };

  const handleGrantConsent = async () => {
    if (!selectedTeamMember || !selectedPage) return;

    await grantPageConsent(
      selectedTeamMember,
      selectedPage,
      consentNotes || undefined,
      expiryDate || undefined
    );

    setShowConsentDialog(false);
    setConsentNotes('');
    setExpiryDate('');
    setSelectedTeamMember('');
    setSelectedPage('');
  };

  const getConsentStatus = (teamMemberId: string, pageKey: string) => {
    const consent = pageConsents.find(
      c => c.medical_team_member_id === teamMemberId && c.page_key === pageKey
    );

    if (!consent) return 'No consent recorded';
    if (consent.revoked_at) return 'Revoked';
    if (!consent.granted) return 'Denied';
    if (consent.expires_at && new Date(consent.expires_at) < new Date()) return 'Expired';
    return 'Active';
  };

  return {
    applicationPages,
    pageConsents,
    loading,
    teams,
    pagesByCategory,
    selectedTeamMember,
    consentNotes,
    setConsentNotes,
    expiryDate,
    setExpiryDate,
    showConsentDialog,
    setShowConsentDialog,
    selectedPage,
    hasConsent,
    handleConsentChange,
    handleGrantConsent,
    getConsentStatus,
  };
};
