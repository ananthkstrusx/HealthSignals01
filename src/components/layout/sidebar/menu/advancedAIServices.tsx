import { Brain, User, Microscope, TrendingUp, Activity, FlaskConical, Bandage, Plane, Wind, Globe, Heart, HeartPulse, Users } from 'lucide-react';
import { MenuGroup } from '../types';

export const advancedAIServicesMenu: MenuGroup = {
  id: 'advanced-ai-services',
  title: 'Advanced AI Services',
  icon: Brain,
  roles: ['super_user'],
  submenus: [
    { 
      id: 'senior-care', 
      title: 'Forecura Senior Care Hub', 
      label: 'Senior Care Hub',
      path: '/senior-care-hub', 
      icon: HeartPulse,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'acuvital-multi',
      title: 'AcuVital One (Multiple Scans)',
      label: 'AcuVital One (Multi-Scan)',
      path: '/ai/acuvital-multi',
      icon: Users,
      roles: ['super_user'],
      badge: 'research'
    },
    {
      id: 'ai-twinsphere-ctm',
      title: 'Forecura TwinSphere CTM™',
      label: 'TwinSphere CTM™',
      path: '/ai/twinsphere-ctm',
      icon: FlaskConical,
      roles: ['super_user'],
      badge: 'research'
    },
    {
      id: 'ai-twinsphere',
      title: 'Forecura TwinSphere™',
      label: 'TwinSphere™',
      path: '/ai/twinsphere',
      icon: Globe,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-vitalfusion-dev',
      title: 'Forecura Vytalynx (Vitals & Biomarkers) (Dev)',
      label: 'Forecura Vytalynx (Vitals & Biomarkers) (Dev)',
      path: '/ai/vitalfusion',
      icon: Activity,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-vitalfusion-dev-new',
      title: 'Forecura Vytalynx Dev (Reimplemented)',
      label: 'Vytalynx Dev (New)',
      path: '/ai/vitalfusion-dev-new',
      icon: Activity,
      roles: ['super_user'],
      badge: 'new'
    },
    {
      id: 'aibvm',
      title: 'Forecura AI Biomarkers Validation',
      label: 'AI Biomarkers Validation',
      path: '/aibvm',
      icon: FlaskConical,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-disease-progression',
      title: 'Forecura AI Disease Progression',
      label: 'AI Disease Progression',
      path: '/ai/disease-progression',
      icon: TrendingUp,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-dermatology',
      title: 'Forecura AI Dermatology',
      label: 'AI Dermatology',
      path: '/ai/dermatology',
      icon: User,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-neuro-psychiatry',
      title: 'Forecura AI Neuro Psychiatry',
      label: 'AI Neuro Psychiatry',
      path: '/ai/neuro-psychiatry',
      icon: Brain,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-genomics',
      title: 'Forecura AI Genomics',
      label: 'AI Genomics',
      path: '/ai/genomics',
      icon: Microscope,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-cancer-intelligence',
      title: 'Forecura AI Cancer Intelligence',
      label: 'AI Cancer Intelligence',
      path: '/ai/cancer-intelligence',
      icon: Microscope,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-wound-management',
      title: 'Forecura AI Wound Management',
      label: 'AI Wound Management',
      path: '/ai-wound-management',
      icon: Bandage,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-crew-health',
      title: 'Forecura AI Crew Health',
      label: 'AI Crew Health',
      path: '/org/crew-health',
      icon: Plane,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-respiratory-dynamics',
      title: 'Forecura AI Respiratory Dynamics',
      label: 'AI Respiratory Dynamics',
      path: '/org/respiratory-dynamics',
      icon: Wind,
      roles: ['super_user'],
      badge: 'dev'
    },
    {
      id: 'ai-ecg',
      title: 'Forecura AI ECG',
      label: 'AI ECG',
      path: '/ai/ecg',
      icon: Heart,
      roles: ['super_user'],
      badge: 'dev'
    }
  ]
};
