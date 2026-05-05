
import { Brain, Eye, Stethoscope, Activity, FileText, Gamepad2, Video, User, Heart, Ruler, FlaskConical } from 'lucide-react';
import { MenuGroup } from '../types';

export const newAIServicesMenu: MenuGroup = {
  id: 'new-ai-services',
  title: 'New AI Services (In Research)',
  icon: Brain,
  roles: ['super_user'], // SECURITY: Restricted to super users only
  submenus: [
    {
      id: 'ai-wellbeing-score',
      title: 'Forecura AI Well Being Score',
      label: 'AI Well Being Score',
      path: '/ai/wellbeing-score',
      icon: Activity,
      badge: 'research'
    },
    {
      id: 'ai-optical-anthropometry',
      title: 'Forecura AI Optical Anthropometry',
      label: 'Optical Anthropometry (ZROAP™)',
      path: '/ai/optical-anthropometry',
      icon: Ruler,
      badge: 'research'
    },
    {
      id: 'ai-cardiovascular',
      title: 'Forecura AI Cardiovascular Intelligence',
      label: 'AI Cardiovascular Intelligence',
      path: '/health-vault/ai-cardiovascular',
      icon: Heart,
      badge: 'research'
    },
    {
      id: 'ai-cardio-bio-age',
      title: 'Forecura AI Cardio-Biological Age',
      label: 'Cardio-Bio Age Assessment',
      path: '/ai/cardio-bio-age',
      icon: Heart,
      badge: 'research'
    },
    {
      id: 'ai-document-intelligence',
      title: 'Forecura AI Document Intelligence',
      label: 'AI Document Intelligence',
      path: '/ai/document-intelligence',
      icon: FileText,
      badge: 'research'
    },
    {
      id: 'ai-imaging',
      title: 'Forecura AI Imaging',
      label: 'AI Imaging',
      path: '/ai/imaging',
      icon: Video,
      badge: 'research'
    },
    {
      id: 'ai-cognitive',
      title: 'Forecura AI Cognitive (CAS++)',
      label: 'AI Cognitive Assessment',
      path: '/ai/cognitive',
      icon: Brain,
      badge: 'research'
    },
    {
      id: 'ai-lifestyle',
      title: 'Forecura AI Lifestyle',
      label: 'AI Lifestyle',
      path: '/ai/lifestyle',
      icon: Activity,
      badge: 'research'
    },
    {
      id: 'ai-symptoms',
      title: 'Forecura AI Symptoms',
      label: 'AI Symptoms',
      path: '/ai/symptoms',
      icon: Stethoscope,
      badge: 'research'
    },
    {
      id: 'ai-eye-analysis',
      title: 'Forecura AI Eye Analysis',
      label: 'AI Eye Analysis',
      path: '/ai/eye-analysis',
      icon: Eye,
      badge: 'research'
    },
    {
      id: 'ai-asd-360',
      title: 'Forecura AI ASD 360°',
      label: 'AI ASD 360°',
      path: '/ai/asd-360',
      icon: Brain,
      badge: 'research'
    },
    {
      id: 'ai-nudging-rewards',
      title: 'Forecura AI Nudging & Rewards',
      label: 'AI Nudging & Rewards',
      path: '/ai/nudging-rewards',
      icon: Gamepad2,
      badge: 'research'
    },
    {
      id: 'ai-avatar',
      title: 'Forecura AI Avatar',
      label: 'AI Avatar',
      path: '/ai/avatar',
      icon: User,
      badge: 'research'
    }
  ]
};
