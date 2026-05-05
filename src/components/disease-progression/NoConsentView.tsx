
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Crown } from 'lucide-react';

interface NoConsentViewProps {
  loading?: boolean;
  onRequestConsent?: () => Promise<void>;
  isSuperUser?: boolean;
}

const NoConsentView: React.FC<NoConsentViewProps> = ({ 
  loading = false, 
  onRequestConsent,
  isSuperUser = false
}) => {
  return (
    <div className="container mx-auto py-6">
      <div className="flex items-center gap-3 mb-6">
        <h1 className="text-3xl font-bold">AI Disease Progression</h1>
        {isSuperUser && (
          <Badge variant="default" className="bg-purple-600">
            <Crown className="w-4 h-4 mr-1" />
            Super User
          </Badge>
        )}
      </div>
      
      <Card>
        <CardContent className="py-10">
          <div className="text-center">
            {loading ? (
              <p>Loading consent information...</p>
            ) : isSuperUser ? (
              <>
                <h2 className="text-xl font-semibold mb-2">Super User Access</h2>
                <p className="mb-4">As a super user, you have full access to all disease progression features.</p>
                {onRequestConsent && (
                  <Button onClick={onRequestConsent} className="mt-2">
                    Continue to Disease Progression
                  </Button>
                )}
              </>
            ) : (
              <>
                <h2 className="text-xl font-semibold mb-2">Access Restricted</h2>
                <p className="mb-4">You need to provide consent to access disease progression analysis.</p>
                {onRequestConsent && (
                  <Button onClick={onRequestConsent} className="mt-4">
                    Grant Consent
                  </Button>
                )}
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default NoConsentView;
