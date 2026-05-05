
// Import icon types
import { mainMenuItems } from './menu/mainMenu';
import { advancedAIServicesMenu } from './menu/advancedAIServices';
import { newAIServicesMenu } from './menu/newAIServices';
import { medicalServicesMenu } from './menu/medicalServices';
import { organizationManagementMenu } from './menu/organizationManagement';
import { healthDataMenu } from './menu/healthData';
import { dataInputMenu } from './menu/dataInput';
import { interoperabilityMenu } from './menu/interoperability';
import { settingsMenu } from './menu/settings';
import { controlsMenu } from './menu/controls';
import { vitalSignalsMenu } from './menu/vitalSignals';
import { seniorCareMenu } from './menu/seniorCare';
import { healthLensMenu } from './menu/healthLens';
import { healthLensClinicianMenu } from './menu/healthLensClinician';
import { healthLensOrgAdminMenu } from './menu/healthLensOrgAdmin';
import { MenuGroup } from './types';

// Export main menu items (now includes Forecura Monitoring as flat item)
export { mainMenuItems };

// Combine all menu groups (monitoring removed -- tiles handle sub-navigation)
export const menuGroups: MenuGroup[] = [
  healthLensMenu,
  healthLensClinicianMenu,
  healthLensOrgAdminMenu,
  advancedAIServicesMenu,
  newAIServicesMenu,
  vitalSignalsMenu,
  seniorCareMenu,
  medicalServicesMenu,
  organizationManagementMenu,
  healthDataMenu,
  dataInputMenu,
  interoperabilityMenu,
  controlsMenu,
  settingsMenu
];
