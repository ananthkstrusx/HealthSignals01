
export interface ConsentDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onGrantConsent: () => void;
  consentNotes: string;
  setConsentNotes: (notes: string) => void;
  expiryDate: string;
  setExpiryDate: (date: string) => void;
}

export interface TeamMemberConsentCardProps {
  teamMember: any;
  pagesByCategory: Record<string, any[]>;
  hasConsent: (teamMemberId: string, pageKey: string) => boolean;
  getConsentStatus: (teamMemberId: string, pageKey: string) => string;
  onConsentChange: (teamMemberId: string, pageKey: string, granted: boolean) => void;
}

export interface PageConsentCardProps {
  page: any;
  teams: any[];
  hasConsent: (teamMemberId: string, pageKey: string) => boolean;
  getConsentStatus: (teamMemberId: string, pageKey: string) => string;
  onConsentChange: (teamMemberId: string, pageKey: string, granted: boolean) => void;
}
