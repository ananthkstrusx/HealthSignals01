/**
 * AcuVital Calibration Center Page
 * 
 * Full-featured calibration management interface with:
 * - Unified Anchors Table (data from acuvital_unified_anchors)
 * - Clinical Calibration Entry Form
 * - Fitzpatrick Type Selector
 * - Calibration Status Overview
 * - Device Calibration (future)
 * - Passive Learning Status (future)
 */

import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { 
  Settings2, 
  Sliders, 
  Activity, 
  Zap, 
  Database,
  Beaker,
  Palette,
  Camera,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import { UnifiedAnchorsTable } from '@/components/acuvital/calibration/UnifiedAnchorsTable';
import { ClinicalCalibrationForm } from '@/components/acuvital/calibration/ClinicalCalibrationForm';
import { FitzpatrickTypeSelector } from '@/components/acuvital/calibration/FitzpatrickTypeSelector';
import { CalibrationStatusOverview } from '@/components/acuvital/calibration/CalibrationStatusOverview';
import { useUnifiedAnchors } from '@/hooks/acuvital/useUnifiedAnchors';

// Calibration type card configuration
const CALIBRATION_TYPES = [
  { 
    id: 'clinical',
    title: 'Clinical Calibration', 
    description: 'Enter clinical reference values from lab tests',
    icon: Beaker,
    status: 'active',
    tab: 'clinical',
  },
  { 
    id: 'fitzpatrick',
    title: 'Fitzpatrick Type', 
    description: 'Skin tone calibration for optical accuracy',
    icon: Palette,
    status: 'active',
    tab: 'fitzpatrick',
  },
  { 
    id: 'device',
    title: 'Device Calibration', 
    description: 'Camera and sensor optimization',
    icon: Camera,
    status: 'coming_soon',
    tab: 'device',
  },
  { 
    id: 'passive',
    title: 'Passive Learning', 
    description: 'Automatic calibration from scan history',
    icon: TrendingUp,
    status: 'coming_soon',
    tab: 'passive',
  },
];

export function AcuVitalCalibrationPage() {
  const [activeTab, setActiveTab] = useState('overview');
  const { anchors, reconcile, isReconciling } = useUnifiedAnchors();

  const handleCalibrationTypeClick = (type: typeof CALIBRATION_TYPES[0]) => {
    if (type.status === 'active') {
      setActiveTab(type.tab);
    }
  };

  const handleCalibrationSaved = () => {
    // Refresh anchors after save
    reconcile();
  };

  return (
    <div className="container mx-auto px-3 sm:px-6 py-4 sm:py-6 space-y-6">
      {/* Header */}
      <Card className="border-united-gold/30 bg-united-blue-muted/20">
        <CardHeader className="pb-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div className="flex items-center gap-3">
              <Settings2 className="h-8 w-8 text-united-gold" />
              <div>
                <CardTitle className="text-xl sm:text-2xl text-united-navy">
                  AcuVital Calibration Center
                </CardTitle>
                <CardDescription className="mt-1 text-sm">
                  Manage sensor calibration, clinical reference values, and model tuning
                </CardDescription>
              </div>
            </div>
            <div className="flex gap-2 flex-wrap">
              <Badge variant="outline" className="flex items-center gap-1 border-united-gold text-united-navy">
                <Database className="h-3 w-3" />
                {anchors.length} Anchors
              </Badge>
              <Button
                variant="outline"
                size="sm"
                onClick={() => reconcile()}
                disabled={isReconciling}
                className="gap-1 border-united-gold text-united-navy hover:bg-united-gold/10"
              >
                <RefreshCw className={`h-3 w-3 ${isReconciling ? 'animate-spin' : ''}`} />
                Sync
              </Button>
            </div>
          </div>
        </CardHeader>
      </Card>

      {/* Quick Access Calibration Type Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {CALIBRATION_TYPES.map((type) => {
          const Icon = type.icon;
          const isAvailable = type.status === 'active';
          const isSelected = activeTab === type.tab;
          
          return (
            <Card 
              key={type.id}
              className={`border-2 transition-all cursor-pointer ${
                isSelected 
                  ? 'border-united-gold bg-united-navy text-white shadow-lg' 
                  : isAvailable 
                    ? 'border-united-blue-light/30 bg-white hover:border-united-gold hover:shadow-md' 
                    : 'border-muted bg-muted/20 opacity-60'
              }`}
              onClick={() => handleCalibrationTypeClick(type)}
            >
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className={`text-sm flex items-center gap-2 ${isSelected ? 'text-white' : 'text-united-navy'}`}>
                  <Icon className={`h-4 w-4 ${isSelected ? 'text-united-gold' : 'text-united-gold'}`} />
                  {type.title}
                </CardTitle>
              </CardHeader>
              <CardContent className="px-3 pb-3">
                <p className={`text-xs mb-2 line-clamp-2 ${isSelected ? 'text-white/80' : 'text-muted-foreground'}`}>
                  {type.description}
                </p>
                <Badge 
                  variant="outline" 
                  className={`text-[10px] ${
                    isAvailable 
                      ? isSelected
                        ? 'bg-united-gold/20 text-united-gold border-united-gold/40'
                        : 'bg-green-100 text-green-800 border-green-300' 
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {isAvailable ? 'Available' : 'Coming Soon'}
                </Badge>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Navigation Tiles (replacing tabs) */}
      <div className="grid grid-cols-4 gap-2">
        {[
          { value: 'overview', icon: Activity, label: 'Overview' },
          { value: 'clinical', icon: Beaker, label: 'Clinical' },
          { value: 'fitzpatrick', icon: Palette, label: 'Skin Type' },
          { value: 'anchors', icon: Database, label: 'Anchors' },
        ].map((tab) => {
          const Icon = tab.icon;
          const isSelected = activeTab === tab.value;
            return (
              <button
                key={tab.value}
                onClick={() => setActiveTab(tab.value)}
                className={`flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-sm font-medium transition-all min-h-[44px] border-2 ${
                  isSelected
                    ? 'bg-united-navy text-white border-united-gold shadow-lg'
                    : 'bg-white text-united-navy border-united-blue-light/30 hover:border-united-gold hover:shadow-md'
                }`}
              >
                <Icon className={`h-4 w-4 ${isSelected ? 'text-united-gold' : 'text-united-gold'}`} />
                <span className="hidden sm:inline">{tab.label}</span>
              </button>
            );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <CalibrationStatusOverview />
            <UnifiedAnchorsTable onAddCalibration={() => setActiveTab('clinical')} />
          </div>
          
          {/* Info Card */}
          <Card className="border-united-blue-light bg-united-blue-muted/10">
            <CardContent className="py-6">
              <div className="flex items-start gap-4">
                <Activity className="h-8 w-8 text-united-gold flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-united-navy mb-2">About AcuVital Calibration</h3>
                  <p className="text-sm text-muted-foreground">
                    The AcuVital calibration system improves estimation accuracy by incorporating:
                  </p>
                  <ul className="text-sm text-muted-foreground mt-2 space-y-1 list-disc list-inside">
                    <li>Clinical reference values from lab tests (e.g., actual HbA1c readings)</li>
                    <li>Device-specific camera and lighting calibration</li>
                    <li>Fitzpatrick skin type for optical normalization</li>
                    <li>Passive learning from historical scan patterns</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {activeTab === 'clinical' && (
        <ClinicalCalibrationForm onSaved={handleCalibrationSaved} />
      )}

      {activeTab === 'fitzpatrick' && (
        <FitzpatrickTypeSelector onSaved={handleCalibrationSaved} />
      )}

      {activeTab === 'anchors' && (
        <UnifiedAnchorsTable onAddCalibration={() => setActiveTab('clinical')} />
      )}
    </div>
  );
}

export default AcuVitalCalibrationPage;
