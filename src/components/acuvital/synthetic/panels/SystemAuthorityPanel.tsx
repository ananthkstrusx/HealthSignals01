/**
 * System Authority Panel
 * Tabbed display of TRAIN, CALIBRATE, RUN governance prompts
 * Audit-safe documentation for FDA/CDSCO review
 */

import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  GraduationCap, 
  Sliders, 
  Play, 
  Copy, 
  Check, 
  AlertTriangle,
  Shield,
  Info,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { 
  TRAINING_AUTHORITY, 
  CALIBRATION_AUTHORITY, 
  RUN_AUTHORITY,
  exportAuthoritiesToText,
  type SystemAuthority,
} from '@/services/acuvital/syntheticPipeline/SystemAuthoritySpec';
import {
  F_CRC_TRAINING_AUTHORITY,
  F_CRC_CALIBRATION_AUTHORITY,
  F_CRC_RUN_AUTHORITY,
} from '@/services/acuvital/syntheticPipeline/FraminghamContextAuthoritySpec';
import {
  MDC_TRAINING_AUTHORITY,
  MDC_CALIBRATION_AUTHORITY,
  MDC_RUN_AUTHORITY,
} from '@/services/acuvital/syntheticPipeline/MDCAuthoritySpec';
import {
  RSC_TRAINING_AUTHORITY,
  RSC_CALIBRATION_AUTHORITY,
  RSC_RUN_AUTHORITY,
} from '@/services/acuvital/syntheticPipeline/RSCAuthoritySpec';
import {
  LSC_TRAINING_AUTHORITY,
  LSC_CALIBRATION_AUTHORITY,
  LSC_RUN_AUTHORITY,
} from '@/services/acuvital/syntheticPipeline/LSCAuthoritySpec';
import {
  PLC_TRAINING_AUTHORITY,
  PLC_CALIBRATION_AUTHORITY,
  PLC_RUN_AUTHORITY,
} from '@/services/acuvital/syntheticPipeline/PLCAuthoritySpec';

const TAB_CONFIG: Record<string, {
  icon: typeof GraduationCap;
  color: string;
  bgColor: string;
  borderColor: string;
  badgeColor: string;
}> = {
  train: { icon: GraduationCap, color: 'text-blue-600', bgColor: 'bg-blue-50 dark:bg-blue-950/30', borderColor: 'border-blue-200 dark:border-blue-800', badgeColor: 'bg-blue-100 text-blue-700 dark:bg-blue-900 dark:text-blue-300' },
  calibrate: { icon: Sliders, color: 'text-orange-600', bgColor: 'bg-orange-50 dark:bg-orange-950/30', borderColor: 'border-orange-200 dark:border-orange-800', badgeColor: 'bg-orange-100 text-orange-700 dark:bg-orange-900 dark:text-orange-300' },
  run: { icon: Play, color: 'text-green-600', bgColor: 'bg-green-50 dark:bg-green-950/30', borderColor: 'border-green-200 dark:border-green-800', badgeColor: 'bg-green-100 text-green-700 dark:bg-green-900 dark:text-green-300' },
  fcrc_train: { icon: GraduationCap, color: 'text-rose-600', bgColor: 'bg-rose-50 dark:bg-rose-950/30', borderColor: 'border-rose-200 dark:border-rose-800', badgeColor: 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300' },
  fcrc_calibrate: { icon: Sliders, color: 'text-rose-600', bgColor: 'bg-rose-50 dark:bg-rose-950/30', borderColor: 'border-rose-200 dark:border-rose-800', badgeColor: 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300' },
  fcrc_run: { icon: Play, color: 'text-rose-600', bgColor: 'bg-rose-50 dark:bg-rose-950/30', borderColor: 'border-rose-200 dark:border-rose-800', badgeColor: 'bg-rose-100 text-rose-700 dark:bg-rose-900 dark:text-rose-300' },
  mdc_train: { icon: GraduationCap, color: 'text-teal-600', bgColor: 'bg-teal-50 dark:bg-teal-950/30', borderColor: 'border-teal-200 dark:border-teal-800', badgeColor: 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300' },
  mdc_calibrate: { icon: Sliders, color: 'text-teal-600', bgColor: 'bg-teal-50 dark:bg-teal-950/30', borderColor: 'border-teal-200 dark:border-teal-800', badgeColor: 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300' },
  mdc_run: { icon: Play, color: 'text-teal-600', bgColor: 'bg-teal-50 dark:bg-teal-950/30', borderColor: 'border-teal-200 dark:border-teal-800', badgeColor: 'bg-teal-100 text-teal-700 dark:bg-teal-900 dark:text-teal-300' },
  // RSC - Indigo
  rsc_train: { icon: GraduationCap, color: 'text-indigo-600', bgColor: 'bg-indigo-50 dark:bg-indigo-950/30', borderColor: 'border-indigo-200 dark:border-indigo-800', badgeColor: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300' },
  rsc_calibrate: { icon: Sliders, color: 'text-indigo-600', bgColor: 'bg-indigo-50 dark:bg-indigo-950/30', borderColor: 'border-indigo-200 dark:border-indigo-800', badgeColor: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300' },
  rsc_run: { icon: Play, color: 'text-indigo-600', bgColor: 'bg-indigo-50 dark:bg-indigo-950/30', borderColor: 'border-indigo-200 dark:border-indigo-800', badgeColor: 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900 dark:text-indigo-300' },
  // LSC - Violet
  lsc_train: { icon: GraduationCap, color: 'text-violet-600', bgColor: 'bg-violet-50 dark:bg-violet-950/30', borderColor: 'border-violet-200 dark:border-violet-800', badgeColor: 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300' },
  lsc_calibrate: { icon: Sliders, color: 'text-violet-600', bgColor: 'bg-violet-50 dark:bg-violet-950/30', borderColor: 'border-violet-200 dark:border-violet-800', badgeColor: 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300' },
  lsc_run: { icon: Play, color: 'text-violet-600', bgColor: 'bg-violet-50 dark:bg-violet-950/30', borderColor: 'border-violet-200 dark:border-violet-800', badgeColor: 'bg-violet-100 text-violet-700 dark:bg-violet-900 dark:text-violet-300' },
  // PLC - Sky
  plc_train: { icon: GraduationCap, color: 'text-sky-600', bgColor: 'bg-sky-50 dark:bg-sky-950/30', borderColor: 'border-sky-200 dark:border-sky-800', badgeColor: 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300' },
  plc_calibrate: { icon: Sliders, color: 'text-sky-600', bgColor: 'bg-sky-50 dark:bg-sky-950/30', borderColor: 'border-sky-200 dark:border-sky-800', badgeColor: 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300' },
  plc_run: { icon: Play, color: 'text-sky-600', bgColor: 'bg-sky-50 dark:bg-sky-950/30', borderColor: 'border-sky-200 dark:border-sky-800', badgeColor: 'bg-sky-100 text-sky-700 dark:bg-sky-900 dark:text-sky-300' },
};

export function SystemAuthorityPanel() {
  const [activeTab, setActiveTab] = useState<string>('train');
  const [copied, setCopied] = useState(false);

  const handleCopyToClipboard = async () => {
    const text = exportAuthoritiesToText();
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const renderAuthority = (authority: SystemAuthority) => {
    const config = TAB_CONFIG[String(authority.id)] || TAB_CONFIG.train;
    const Icon = config.icon;

    return (
      <div className="space-y-4">
        <Card className={cn('border-2', config.borderColor, config.bgColor)}>
          <CardHeader className="pb-2">
            <div className="flex items-center gap-3">
              <div className={cn('p-2 rounded-lg', config.bgColor)}>
                <Icon className={cn('h-5 w-5', config.color)} />
              </div>
              <div>
                <CardTitle className="text-lg">
                  {authority.id.toUpperCase()} — {authority.role}
                </CardTitle>
                <CardDescription className="text-sm mt-1">
                  {authority.purpose}
                </CardDescription>
              </div>
            </div>
          </CardHeader>
        </Card>

        <Accordion type="multiple" defaultValue={authority.sections.map(s => s.id)} className="space-y-2">
          {authority.sections.map((section, index) => (
            <AccordionItem
              key={section.id}
              value={section.id}
              className={cn(
                'border rounded-lg overflow-hidden',
                section.critical && 'border-amber-300 dark:border-amber-700'
              )}
            >
              <AccordionTrigger className="px-4 py-3 hover:no-underline hover:bg-muted/50">
                <div className="flex items-center gap-3">
                  <Badge variant="outline" className="text-xs font-mono">{index + 1}</Badge>
                  <span className="font-medium">{section.title}</span>
                  {section.critical && (
                    <Badge className="bg-amber-100 text-amber-700 dark:bg-amber-900 dark:text-amber-300 text-xs">
                      <AlertTriangle className="h-3 w-3 mr-1" />CRITICAL
                    </Badge>
                  )}
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-4 pb-4">
                <ul className="space-y-2">
                  {section.content.map((item, idx) => (
                    <li key={idx} className={cn('text-sm flex items-start gap-2',
                      item.startsWith('⛔') && 'text-red-600 dark:text-red-400 font-medium',
                      item.startsWith('⚠️') && 'text-amber-600 dark:text-amber-400 font-medium',
                      item.startsWith('✓') && 'text-green-600 dark:text-green-400',
                      item.startsWith('•') && 'ml-4',
                    )}>
                      {!item.startsWith('⛔') && !item.startsWith('⚠️') && !item.startsWith('✓') && !item.startsWith('•') && (
                        <span className="text-muted-foreground">•</span>
                      )}
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>

        <Alert className={cn('border-2', config.borderColor)}>
          <Shield className={cn('h-4 w-4', config.color)} />
          <AlertDescription className="font-semibold text-foreground">
            🔒 FINAL RULE: {authority.finalRule}
          </AlertDescription>
        </Alert>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Info className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm text-muted-foreground">Audit-safe governance specifications for ML lifecycle</span>
        </div>
        <Button variant="outline" size="sm" onClick={handleCopyToClipboard} className="gap-2">
          {copied ? (<><Check className="h-4 w-4 text-green-500" />Copied!</>) : (<><Copy className="h-4 w-4" />Copy All</>)}
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v)}>
        {/* Core System Authority */}
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Core System Authority</div>
        <TabsList className="grid w-full grid-cols-3 mb-4">
          <TabsTrigger value="train" className="gap-2 data-[state=active]:bg-blue-100 data-[state=active]:text-blue-700 dark:data-[state=active]:bg-blue-900 dark:data-[state=active]:text-blue-300">
            <GraduationCap className="h-4 w-4" />TRAIN
          </TabsTrigger>
          <TabsTrigger value="calibrate" className="gap-2 data-[state=active]:bg-orange-100 data-[state=active]:text-orange-700 dark:data-[state=active]:bg-orange-900 dark:data-[state=active]:text-orange-300">
            <Sliders className="h-4 w-4" />CALIBRATE
          </TabsTrigger>
          <TabsTrigger value="run" className="gap-2 data-[state=active]:bg-green-100 data-[state=active]:text-green-700 dark:data-[state=active]:bg-green-900 dark:data-[state=active]:text-green-300">
            <Play className="h-4 w-4" />RUN
          </TabsTrigger>
        </TabsList>

        {/* F-CRC Authority */}
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">F-CRC (Framingham-Informed Context)</div>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="fcrc_train" className="gap-2 data-[state=active]:bg-rose-100 data-[state=active]:text-rose-700 dark:data-[state=active]:bg-rose-900 dark:data-[state=active]:text-rose-300">
            <GraduationCap className="h-4 w-4" />TRAIN
          </TabsTrigger>
          <TabsTrigger value="fcrc_calibrate" className="gap-2 data-[state=active]:bg-rose-100 data-[state=active]:text-rose-700 dark:data-[state=active]:bg-rose-900 dark:data-[state=active]:text-rose-300">
            <Sliders className="h-4 w-4" />CALIBRATE
          </TabsTrigger>
          <TabsTrigger value="fcrc_run" className="gap-2 data-[state=active]:bg-rose-100 data-[state=active]:text-rose-700 dark:data-[state=active]:bg-rose-900 dark:data-[state=active]:text-rose-300">
            <Play className="h-4 w-4" />RUN
          </TabsTrigger>
        </TabsList>

        {/* MDC Authority */}
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">MDC (Metabolic Dysregulation Context)</div>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="mdc_train" className="gap-2 data-[state=active]:bg-teal-100 data-[state=active]:text-teal-700 dark:data-[state=active]:bg-teal-900 dark:data-[state=active]:text-teal-300">
            <GraduationCap className="h-4 w-4" />TRAIN
          </TabsTrigger>
          <TabsTrigger value="mdc_calibrate" className="gap-2 data-[state=active]:bg-teal-100 data-[state=active]:text-teal-700 dark:data-[state=active]:bg-teal-900 dark:data-[state=active]:text-teal-300">
            <Sliders className="h-4 w-4" />CALIBRATE
          </TabsTrigger>
          <TabsTrigger value="mdc_run" className="gap-2 data-[state=active]:bg-teal-100 data-[state=active]:text-teal-700 dark:data-[state=active]:bg-teal-900 dark:data-[state=active]:text-teal-300">
            <Play className="h-4 w-4" />RUN
          </TabsTrigger>
        </TabsList>

        {/* RSC Authority */}
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">RSC (Renal Stress Context)</div>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="rsc_train" className="gap-2 data-[state=active]:bg-indigo-100 data-[state=active]:text-indigo-700 dark:data-[state=active]:bg-indigo-900 dark:data-[state=active]:text-indigo-300">
            <GraduationCap className="h-4 w-4" />TRAIN
          </TabsTrigger>
          <TabsTrigger value="rsc_calibrate" className="gap-2 data-[state=active]:bg-indigo-100 data-[state=active]:text-indigo-700 dark:data-[state=active]:bg-indigo-900 dark:data-[state=active]:text-indigo-300">
            <Sliders className="h-4 w-4" />CALIBRATE
          </TabsTrigger>
          <TabsTrigger value="rsc_run" className="gap-2 data-[state=active]:bg-indigo-100 data-[state=active]:text-indigo-700 dark:data-[state=active]:bg-indigo-900 dark:data-[state=active]:text-indigo-300">
            <Play className="h-4 w-4" />RUN
          </TabsTrigger>
        </TabsList>

        {/* LSC Authority */}
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">LSC (Liver Stress Context)</div>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="lsc_train" className="gap-2 data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700 dark:data-[state=active]:bg-violet-900 dark:data-[state=active]:text-violet-300">
            <GraduationCap className="h-4 w-4" />TRAIN
          </TabsTrigger>
          <TabsTrigger value="lsc_calibrate" className="gap-2 data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700 dark:data-[state=active]:bg-violet-900 dark:data-[state=active]:text-violet-300">
            <Sliders className="h-4 w-4" />CALIBRATE
          </TabsTrigger>
          <TabsTrigger value="lsc_run" className="gap-2 data-[state=active]:bg-violet-100 data-[state=active]:text-violet-700 dark:data-[state=active]:bg-violet-900 dark:data-[state=active]:text-violet-300">
            <Play className="h-4 w-4" />RUN
          </TabsTrigger>
        </TabsList>

        {/* PLC Authority */}
        <div className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 mt-4">PLC (Pulmonary Load Context)</div>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="plc_train" className="gap-2 data-[state=active]:bg-sky-100 data-[state=active]:text-sky-700 dark:data-[state=active]:bg-sky-900 dark:data-[state=active]:text-sky-300">
            <GraduationCap className="h-4 w-4" />TRAIN
          </TabsTrigger>
          <TabsTrigger value="plc_calibrate" className="gap-2 data-[state=active]:bg-sky-100 data-[state=active]:text-sky-700 dark:data-[state=active]:bg-sky-900 dark:data-[state=active]:text-sky-300">
            <Sliders className="h-4 w-4" />CALIBRATE
          </TabsTrigger>
          <TabsTrigger value="plc_run" className="gap-2 data-[state=active]:bg-sky-100 data-[state=active]:text-sky-700 dark:data-[state=active]:bg-sky-900 dark:data-[state=active]:text-sky-300">
            <Play className="h-4 w-4" />RUN
          </TabsTrigger>
        </TabsList>

        {/* Core */}
        <TabsContent value="train" className="mt-4">{renderAuthority(TRAINING_AUTHORITY)}</TabsContent>
        <TabsContent value="calibrate" className="mt-4">{renderAuthority(CALIBRATION_AUTHORITY)}</TabsContent>
        <TabsContent value="run" className="mt-4">{renderAuthority(RUN_AUTHORITY)}</TabsContent>

        {/* F-CRC */}
        <TabsContent value="fcrc_train" className="mt-4">{renderAuthority(F_CRC_TRAINING_AUTHORITY)}</TabsContent>
        <TabsContent value="fcrc_calibrate" className="mt-4">{renderAuthority(F_CRC_CALIBRATION_AUTHORITY)}</TabsContent>
        <TabsContent value="fcrc_run" className="mt-4">{renderAuthority(F_CRC_RUN_AUTHORITY)}</TabsContent>

        {/* MDC */}
        <TabsContent value="mdc_train" className="mt-4">{renderAuthority(MDC_TRAINING_AUTHORITY)}</TabsContent>
        <TabsContent value="mdc_calibrate" className="mt-4">{renderAuthority(MDC_CALIBRATION_AUTHORITY)}</TabsContent>
        <TabsContent value="mdc_run" className="mt-4">{renderAuthority(MDC_RUN_AUTHORITY)}</TabsContent>

        {/* RSC */}
        <TabsContent value="rsc_train" className="mt-4">{renderAuthority(RSC_TRAINING_AUTHORITY)}</TabsContent>
        <TabsContent value="rsc_calibrate" className="mt-4">{renderAuthority(RSC_CALIBRATION_AUTHORITY)}</TabsContent>
        <TabsContent value="rsc_run" className="mt-4">{renderAuthority(RSC_RUN_AUTHORITY)}</TabsContent>

        {/* LSC */}
        <TabsContent value="lsc_train" className="mt-4">{renderAuthority(LSC_TRAINING_AUTHORITY)}</TabsContent>
        <TabsContent value="lsc_calibrate" className="mt-4">{renderAuthority(LSC_CALIBRATION_AUTHORITY)}</TabsContent>
        <TabsContent value="lsc_run" className="mt-4">{renderAuthority(LSC_RUN_AUTHORITY)}</TabsContent>

        {/* PLC */}
        <TabsContent value="plc_train" className="mt-4">{renderAuthority(PLC_TRAINING_AUTHORITY)}</TabsContent>
        <TabsContent value="plc_calibrate" className="mt-4">{renderAuthority(PLC_CALIBRATION_AUTHORITY)}</TabsContent>
        <TabsContent value="plc_run" className="mt-4">{renderAuthority(PLC_RUN_AUTHORITY)}</TabsContent>
      </Tabs>

      <div className="text-center text-xs text-muted-foreground pt-4 border-t">
        AI Estimate – Not for Diagnostics
      </div>
    </div>
  );
}

export default SystemAuthorityPanel;
