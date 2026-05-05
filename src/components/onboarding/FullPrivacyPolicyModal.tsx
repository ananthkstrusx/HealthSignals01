import React from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';

interface FullPrivacyPolicyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const FullPrivacyPolicyModal: React.FC<FullPrivacyPolicyModalProps> = ({ 
  open, 
  onOpenChange 
}) => {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh]">
        <DialogHeader>
          <DialogTitle>Privacy Policy</DialogTitle>
          <DialogDescription>
            How Forecura collects, uses, and protects your data
          </DialogDescription>
        </DialogHeader>
        <ScrollArea className="h-[60vh] pr-4">
          <div className="space-y-6 text-sm">
            <section>
              <h3 className="font-semibold text-base mb-2">1. Data Collection</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Forecura collects the following types of data:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Facial video frames during SpectraSense scanning (processed in real-time, not stored)</li>
                <li>Demographic information (age, gender, ethnicity for calibration)</li>
                <li>Device metadata (camera specifications, lighting conditions)</li>
                <li>Derived AI biomarker values and wellness indicators</li>
                <li>Usage patterns and interaction logs</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">2. Data Processing</h3>
              <p className="text-muted-foreground leading-relaxed">
                Video frames are processed in real-time using on-device and cloud-based AI models. 
                Raw video data is NOT stored unless you explicitly enable video recording for 
                clinical review purposes. Only derived biomarker values and metadata are retained.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">3. Data Storage and Security</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Your data is protected through:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>End-to-end encryption for data in transit (TLS 1.3)</li>
                <li>AES-256 encryption for data at rest</li>
                <li>Secure cloud infrastructure with HIPAA-compliant hosting</li>
                <li>Role-based access controls and audit logging</li>
                <li>Regular security audits and penetration testing</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">4. Data Usage</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                Your data is used for:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li>Generating personalized wellness indicators and recommendations</li>
                <li>Improving AI model accuracy through de-identified, aggregated analysis</li>
                <li>Research and development (with explicit consent and anonymization)</li>
                <li>Regulatory compliance and quality assurance</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">5. Your Rights (GDPR, DPDP, PDPA)</h3>
              <p className="text-muted-foreground leading-relaxed mb-2">
                You have the right to:
              </p>
              <ul className="list-disc pl-6 space-y-1 text-muted-foreground">
                <li><strong>Access:</strong> Request a copy of your personal data</li>
                <li><strong>Rectification:</strong> Correct inaccurate or incomplete data</li>
                <li><strong>Erasure:</strong> Request deletion of your data ("right to be forgotten")</li>
                <li><strong>Portability:</strong> Export your data in machine-readable format</li>
                <li><strong>Withdraw consent:</strong> Revoke data processing permissions at any time</li>
                <li><strong>Restrict processing:</strong> Limit how your data is used</li>
              </ul>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">6. Data Sharing</h3>
              <p className="text-muted-foreground leading-relaxed">
                Forecura does NOT sell your personal data. We may share anonymized, aggregated data 
                with research partners or regulatory authorities. Personal health information is only 
                shared with your explicit consent or as required by law.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">7. Data Retention</h3>
              <p className="text-muted-foreground leading-relaxed">
                We retain your data for as long as your account is active or as needed to provide 
                services. You may request deletion at any time. Some data may be retained longer 
                for legal compliance (typically 7 years for medical records in applicable jurisdictions).
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">8. Cookies and Tracking</h3>
              <p className="text-muted-foreground leading-relaxed">
                We use essential cookies for authentication and session management. Analytics cookies 
                are opt-in only. You can manage cookie preferences in your browser settings.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">9. Children's Privacy</h3>
              <p className="text-muted-foreground leading-relaxed">
                Forecura is not intended for use by individuals under 18 years of age without parental 
                or guardian consent. We do not knowingly collect data from minors without authorization.
              </p>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">10. International Transfers & Regional Compliance</h3>
              <p className="text-muted-foreground leading-relaxed mb-3">
                We comply with data protection laws globally: HIPAA 🇺🇸, GDPR 🇪🇺, PDPA 🇲🇾, and DPDP Act 🇮🇳.
              </p>
              
              <div className="bg-accent/10 p-3 rounded mb-2">
                <p className="font-semibold text-sm">🇮🇳 India (DPDP Act 2023):</p>
                <p className="text-xs text-muted-foreground">
                  We are a Significant Data Fiduciary. Your data is stored in India (Mumbai). 
                  You have rights to access (7 days), correction, erasure (30 days), and grievance redressal (30 days).
                  Children under 18 require parental consent. Breach notification within 72 hours.
                </p>
              </div>

              <div className="bg-accent/10 p-3 rounded">
                <p className="font-semibold text-sm">🇲🇾 Malaysia (PDPA 2010):</p>
                <p className="text-xs text-muted-foreground">
                  Access and correction rights (21 days). Breach notification within 7 days to Commissioner.
                </p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">11. Contact & Grievance Redressal</h3>
              <div className="space-y-2 text-muted-foreground">
                <p className="text-sm"><strong>Data Protection Officers:</strong></p>
                <ul className="list-disc pl-6 space-y-1 text-xs">
                  <li>🇮🇳 India: dpo@forecura.health</li>
                  <li>🇲🇾 Malaysia: dpo.malaysia@forecura.health</li>
                  <li>General: compliance@forecura.ai</li>
                </ul>
                <p className="text-xs mt-2">
                  🇮🇳 Indian users: Submit grievances via Settings → Grievance Redressal (30-day resolution)
                </p>
              </div>
            </section>

            <section>
              <h3 className="font-semibold text-base mb-2">12. Updates to This Policy</h3>
              <p className="text-muted-foreground leading-relaxed">
                We may update this privacy policy periodically. Material changes will be communicated 
                via email and in-app notifications. Continued use after changes indicates acceptance.
              </p>
            </section>
          </div>
        </ScrollArea>
      </DialogContent>
    </Dialog>
  );
};
