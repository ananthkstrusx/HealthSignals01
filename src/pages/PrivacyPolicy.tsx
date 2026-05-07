import React, { memo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Shield, Lock, FileText, Mail } from 'lucide-react';

const PrivacyPolicy = () => {
  return (
    <div className="container mx-auto py-8 px-4 max-w-5xl">
      <Card>
        <CardHeader>
          <div className="flex items-center gap-3">
            <Shield className="h-8 w-8 text-primary" />
            <CardTitle className="text-3xl">Privacy Policy & Data Protection Notice</CardTitle>
          </div>
          <p className="text-muted-foreground mt-2">
            Last Updated: {new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}
          </p>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[600px] pr-4">
            <div className="space-y-8">
              {/* Introduction */}
              <section>
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Introduction
                </h2>
                <p className="text-muted-foreground leading-relaxed">
                  Forecura Health ("we", "us", "our") is committed to protecting your personal health information (PHI) and 
                  complying with data protection regulations including HIPAA (USA), PDPA (Malaysia), PDPA (Singapore), and 
                  DPDPA (India). This Privacy Policy explains how we collect, use, store, and protect your health data.
                </p>
              </section>

              <Separator />

              {/* Data Collection */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">1. Data We Collect</h2>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">Personal Information:</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
                      <li>Name, date of birth, gender, contact details</li>
                      <li>National ID numbers (as required by jurisdiction)</li>
                      <li>Emergency contact information</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-2">Health Information:</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
                      <li>Medical history, diagnoses, test results</li>
                      <li>Vital signs (blood pressure, heart rate, etc.)</li>
                      <li>Biomarker readings and AI-analyzed health metrics</li>
                      <li>Prescriptions and treatment plans</li>
                      <li>Medical images and diagnostic reports</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-2">Technical Data:</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
                      <li>Device information, IP address, browser type</li>
                      <li>Usage data and access logs (for security auditing)</li>
                      <li>Biometric authentication data (stored locally on your device)</li>
                    </ul>
                  </div>
                </div>
              </section>

              <Separator />

              {/* Purpose of Processing */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">2. Purpose of Data Processing</h2>
                <div className="space-y-3 text-muted-foreground">
                  <p><strong>Healthcare Services:</strong> Providing AI-powered health analysis, disease risk assessment, care coordination, and teleconsultation services.</p>
                  <p><strong>Medical Team Collaboration:</strong> Sharing your health data with physicians, nurses, and medical providers you authorize.</p>
                  <p><strong>Research & Development:</strong> Improving our AI models using anonymized data (only with your explicit consent).</p>
                  <p><strong>Legal Compliance:</strong> Meeting regulatory requirements (HIPAA, PDPA, DPDPA) and responding to legal requests.</p>
                  <p><strong>Security & Fraud Prevention:</strong> Detecting unauthorized access and protecting your data from breaches.</p>
                </div>
              </section>

              <Separator />

              {/* Data Storage & Retention */}
              <section>
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                  <Lock className="h-5 w-5" />
                  3. Data Storage & Retention
                </h2>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">Where Your Data is Stored:</h3>
                    <p className="text-muted-foreground">
                      Your health data is encrypted and stored on secure Supabase servers (PostgreSQL database with 
                      row-level security). Some data may be cached locally on your device with AES-GCM 256-bit encryption 
                      for offline access (requires your consent).
                    </p>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-2">Cross-Border Transfers:</h3>
                    <p className="text-muted-foreground">
                      Your data may be transferred to servers located in regions outside your country. We implement 
                      appropriate safeguards including encryption, access controls, and contractual protections.
                    </p>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-2">Retention Periods:</h3>
                    <ul className="list-disc list-inside space-y-1 text-muted-foreground ml-4">
                      <li>Active medical records: Retained while you use our service + 7 years (legal requirement)</li>
                      <li>Audit logs: 7 years (regulatory compliance)</li>
                      <li>Cached local data: Maximum 24 hours or until you clear cache</li>
                      <li>Consent history: 7 years after withdrawal (audit trail)</li>
                    </ul>
                  </div>
                </div>
              </section>

              <Separator />

              {/* Your Rights */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">4. Your Data Protection Rights</h2>
                <div className="space-y-4">
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="text-lg font-medium mb-2">🔍 Right to Access</h3>
                    <p className="text-muted-foreground">
                      Request a copy of all personal data we hold about you. Response time: Within 30 days.
                    </p>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="text-lg font-medium mb-2">✏️ Right to Correction</h3>
                    <p className="text-muted-foreground">
                      Update or correct inaccurate personal information through your account settings.
                    </p>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="text-lg font-medium mb-2">🗑️ Right to Erasure (Right to be Forgotten)</h3>
                    <p className="text-muted-foreground">
                      Request deletion of your personal data. We will delete within 30 days, except where retention 
                      is required by law (e.g., audit logs for 7 years). Use "Delete My Data" in Account Settings.
                    </p>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="text-lg font-medium mb-2">📦 Right to Data Portability</h3>
                    <p className="text-muted-foreground">
                      Download your health data in machine-readable formats (JSON, CSV, PDF). Use "Export My Data" 
                      in Account Settings.
                    </p>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="text-lg font-medium mb-2">🚫 Right to Withdraw Consent</h3>
                    <p className="text-muted-foreground">
                      Revoke data sharing consent at any time through Consent Center. Withdrawal is as easy as granting.
                    </p>
                  </div>
                  <div className="bg-muted/50 p-4 rounded-lg">
                    <h3 className="text-lg font-medium mb-2">🛡️ Right to Object</h3>
                    <p className="text-muted-foreground">
                      Object to processing of your data for marketing or research purposes.
                    </p>
                  </div>
                </div>
              </section>

              <Separator />

              {/* Security Measures */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">5. Security Measures</h2>
                <ul className="space-y-2 text-muted-foreground">
                  <li>✅ AES-GCM 256-bit encryption for data at rest</li>
                  <li>✅ TLS 1.3 encryption for data in transit</li>
                  <li>✅ Row-level security (RLS) policies in database</li>
                  <li>✅ Multi-factor authentication (MFA) with biometrics</li>
                  <li>✅ Comprehensive audit logging of all data access</li>
                  <li>✅ Regular security audits and penetration testing</li>
                  <li>✅ Account lockout after 5 failed login attempts</li>
                </ul>
              </section>

              <Separator />

              {/* Data Breach Notification */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">6. Data Breach Notification</h2>
                <p className="text-muted-foreground mb-3">
                  In the unlikely event of a data breach affecting your personal health information:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li><strong>Singapore users:</strong> We will notify the Personal Data Protection Commission (PDPC) 
                    within 3 calendar days and notify you as soon as practicable.</li>
                  <li><strong>Malaysia users:</strong> We will notify you and the PDPC if the breach poses a risk of harm.</li>
                  <li><strong>India users:</strong> We will notify the Data Protection Board and affected users without 
                    undue delay.</li>
                  <li><strong>USA users:</strong> We comply with HIPAA breach notification rules (60 days).</li>
                </ul>
                <p className="text-muted-foreground mt-3">
                  Notifications will include: what happened, what data was affected, what we're doing to fix it, 
                  and steps you should take to protect yourself.
                </p>
              </section>

              <Separator />

              {/* Third-Party Sharing */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">7. Third-Party Data Sharing</h2>
                <p className="text-muted-foreground mb-3">
                  We do NOT sell your health data. We only share your data with:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li><strong>Medical Providers:</strong> Physicians, nurses, and medical teams you explicitly authorize</li>
                  <li><strong>Service Providers:</strong> Supabase (hosting), Lovable (platform), payment processors 
                    (under strict data processing agreements)</li>
                  <li><strong>Legal Authorities:</strong> When required by law or court order</li>
                  <li><strong>Research Partners:</strong> Only anonymized data and only with your explicit consent</li>
                </ul>
              </section>

              <Separator />

              {/* Cookies & Tracking */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">8. Cookies & Local Storage</h2>
                <p className="text-muted-foreground mb-3">
                  We use essential cookies and local storage for:
                </p>
                <ul className="list-disc list-inside space-y-2 text-muted-foreground ml-4">
                  <li>Authentication and session management</li>
                  <li>User preferences and settings</li>
                  <li>Encrypted offline cache (with your consent)</li>
                </ul>
                <p className="text-muted-foreground mt-3">
                  We do NOT use tracking cookies or third-party advertising cookies.
                </p>
              </section>

              <Separator />

              {/* Children's Privacy */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">9. Children's Privacy</h2>
                <p className="text-muted-foreground">
                  Our services are designed for adults (18+) and children with parental consent. If you are under 18, 
                  your parent or guardian must create and manage your account. We require verifiable parental consent 
                  before collecting any health data from minors.
                </p>
              </section>

              <Separator />

              {/* Updates to Policy */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">10. Updates to This Policy</h2>
                <p className="text-muted-foreground">
                  We may update this Privacy Policy to reflect changes in our practices or legal requirements. 
                  We will notify you of significant changes via email or in-app notification at least 30 days 
                  before they take effect. Your continued use of our services after changes indicates acceptance.
                </p>
              </section>

              <Separator />

              {/* Contact & Complaints */}
              <section>
                <h2 className="text-2xl font-semibold mb-4 flex items-center gap-2">
                  <Mail className="h-5 w-5" />
                  11. Contact Us & File Complaints
                </h2>
                <div className="space-y-4">
                  <div>
                    <h3 className="text-lg font-medium mb-2">Data Protection Officer (DPO):</h3>
                    <p className="text-muted-foreground">
                      Email: dpo@forecura.com<br />
                      Response time: Within 5 business days
                    </p>
                  </div>
                  <div>
                    <h3 className="text-lg font-medium mb-2">File a Complaint with Regulators:</h3>
                    <ul className="space-y-2 text-muted-foreground">
                      <li><strong>Singapore:</strong> Personal Data Protection Commission (PDPC) - www.pdpc.gov.sg</li>
                      <li><strong>Malaysia:</strong> Personal Data Protection Commissioner - www.pdp.gov.my</li>
                      <li><strong>India:</strong> Data Protection Board (to be established under DPDPA 2023)</li>
                      <li><strong>USA:</strong> HHS Office for Civil Rights (HIPAA complaints) - www.hhs.gov/ocr</li>
                    </ul>
                  </div>
                </div>
              </section>

              <Separator />

              {/* Jurisdiction-Specific Notes */}
              <section>
                <h2 className="text-2xl font-semibold mb-4">12. Jurisdiction-Specific Information</h2>
                <div className="space-y-4">
                  <div className="border-l-4 border-primary pl-4">
                    <h3 className="text-lg font-medium mb-2">🇸🇬 Singapore (PDPA 2012, amended 2020)</h3>
                    <p className="text-muted-foreground text-sm">
                      We comply with Singapore's PDPA including mandatory breach notification (within 3 days to PDPC), 
                      data portability obligations, and Do Not Call (DNC) Registry for marketing communications. 
                      You can contact PDPC at 1800-275-7732.
                    </p>
                  </div>
                  <div className="border-l-4 border-primary pl-4">
                    <h3 className="text-lg font-medium mb-2">🇲🇾 Malaysia (PDPA 2010)</h3>
                    <p className="text-muted-foreground text-sm">
                      We comply with Malaysia's PDPA including purpose limitation, data retention limits, and security 
                      safeguards. You have the right to access, correct, and withdraw consent. Contact the Personal Data 
                      Protection Commissioner at +603-8911 7000.
                    </p>
                  </div>
                  <div className="border-l-4 border-primary pl-4">
                    <h3 className="text-lg font-medium mb-2">🇮🇳 India (DPDPA 2023)</h3>
                    <p className="text-muted-foreground text-sm">
                      We comply with India's Digital Personal Data Protection Act 2023 including consent requirements, 
                      data localization (where applicable), and rights to correction, erasure, and grievance redressal. 
                      Notices are available in Hindi and other Indian languages upon request.
                    </p>
                  </div>
                  <div className="border-l-4 border-primary pl-4">
                    <h3 className="text-lg font-medium mb-2">🇺🇸 USA (HIPAA)</h3>
                    <p className="text-muted-foreground text-sm">
                      We are a HIPAA-covered entity and comply with the Privacy Rule, Security Rule, and Breach 
                      Notification Rule. You have rights under HIPAA including access to medical records, amendment 
                      requests, and accounting of disclosures. Contact HHS OCR at 1-800-368-1019.
                    </p>
                  </div>
                </div>
              </section>

              {/* Acceptance */}
              <section className="bg-primary/10 p-6 rounded-lg mt-8">
                <h3 className="text-xl font-semibold mb-3">Acceptance of This Policy</h3>
                <p className="text-muted-foreground">
                  By using Forecura Health services, you acknowledge that you have read, understood, and agree to 
                  this Privacy Policy. If you do not agree, please do not use our services.
                </p>
              </section>
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
};

export default PrivacyPolicy;
