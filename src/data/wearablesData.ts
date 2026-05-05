
import { WearablePlatformInfo, MeasurementDeviceInfo } from '@/types/wearables';

export const WEARABLE_PLATFORMS: WearablePlatformInfo[] = [
  {
    id: 'apple_health',
    name: 'Apple Health',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect to Apple Health to sync your health and fitness data.',
    connectUrl: '/interop/apple-health',
    dataTypes: ['Activity', 'Heart Rate', 'Sleep', 'Steps', 'Blood Pressure', 'Weight'],
    authType: 'oauth'
  },
  {
    id: 'fitbit',
    name: 'Fitbit',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect your Fitbit device to track activity, sleep, and more.',
    connectUrl: '/interop/fitbit',
    learnMoreUrl: 'https://www.fitbit.com',
    dataTypes: ['Activity', 'Heart Rate', 'Sleep', 'Steps', 'Exercise'],
    authType: 'oauth',
    credentials: {
      fields: [
        { name: 'Client ID', key: 'clientId', type: 'text', required: true, placeholder: 'Enter Fitbit Client ID' },
        { name: 'Client Secret', key: 'clientSecret', type: 'password', required: true, placeholder: 'Enter Fitbit Client Secret' }
      ]
    }
  },
  {
    id: 'oura_ring',
    name: 'Oura Ring',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect your Oura Ring to track sleep, recovery, and activity.',
    connectUrl: '/interop/oura',
    learnMoreUrl: 'https://ouraring.com',
    dataTypes: ['Sleep', 'Readiness', 'Activity', 'Heart Rate', 'Body Temperature'],
    authType: 'credentials',
    credentials: {
      fields: [
        { name: 'Personal Access Token', key: 'accessToken', type: 'password', required: true, placeholder: 'Enter your Oura Ring API token' }
      ]
    }
  },
  {
    id: 'google_fit',
    name: 'Google Fit',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect to Google Fit to track your health and fitness data.',
    connectUrl: '/interop/google-fit',
    dataTypes: ['Activity', 'Heart Rate', 'Steps', 'Workouts', 'Sleep'],
    authType: 'oauth',
    credentials: {
      fields: [
        { name: 'Client ID', key: 'clientId', type: 'text', required: true, placeholder: 'Enter Google Fit Client ID' },
        { name: 'Client Secret', key: 'clientSecret', type: 'password', required: true, placeholder: 'Enter Google Fit Client Secret' }
      ]
    }
  }
];

export const MEASUREMENT_DEVICES: MeasurementDeviceInfo[] = [
  {
    id: 'omron',
    name: 'Omron',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect your Omron device for accurate blood pressure monitoring.',
    connectInstructions: 'Pair your Omron device via Bluetooth and follow the instructions.',
    learnMoreUrl: 'https://www.omron-healthcare.com',
    measuredParameters: ['Blood Pressure', 'Heart Rate'],
    connectionType: 'bluetooth',
    credentials: {
      fields: [
        { name: 'Device ID', key: 'deviceId', type: 'text', required: true, placeholder: 'Enter device ID' },
        { name: 'PIN', key: 'pin', type: 'password', required: false, placeholder: 'Enter device PIN if required' }
      ]
    }
  },
  {
    id: 'polar_verity_sense',
    name: 'Polar Verity Sense',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect your Polar Verity Sense for optical heart rate measurement.',
    connectInstructions: 'Enable Bluetooth on your device and pair with the Polar Verity Sense.',
    learnMoreUrl: 'https://www.polar.com/products/accessories/polar-verity-sense',
    measuredParameters: ['Heart Rate', 'Activity', 'Distance', 'Speed'],
    connectionType: 'bluetooth'
  },
  {
    id: 'ihealth',
    name: 'iHealth',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect your iHealth devices for comprehensive health monitoring.',
    connectInstructions: 'Download the iHealth app, register your device, and connect via Bluetooth.',
    learnMoreUrl: 'https://ihealthlabs.com',
    measuredParameters: ['Blood Pressure', 'Blood Oxygen', 'Temperature', 'Weight', 'Sleep'],
    connectionType: 'wifi',
    credentials: {
      fields: [
        { name: 'API Key', key: 'apiKey', type: 'text', required: true, placeholder: 'Enter iHealth API key' },
        { name: 'Secret', key: 'secret', type: 'password', required: true, placeholder: 'Enter iHealth secret' }
      ]
    }
  },
  {
    id: 'withings',
    name: 'Withings',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect your Withings devices for comprehensive health tracking.',
    connectInstructions: 'Pair your Withings device via Bluetooth and follow the setup instructions.',
    learnMoreUrl: 'https://www.withings.com',
    measuredParameters: ['Weight', 'Body Composition', 'Blood Pressure', 'Sleep', 'Activity'],
    connectionType: 'wifi',
    credentials: {
      fields: [
        { name: 'Client ID', key: 'clientId', type: 'text', required: true, placeholder: 'Enter Withings Client ID' },
        { name: 'Consumer Secret', key: 'consumerSecret', type: 'password', required: true, placeholder: 'Enter Withings Consumer Secret' }
      ]
    }
  },
  {
    id: 'other',
    name: 'Other Device',
    icon: '/lovable-uploads/12934fbb-dc9f-411f-838d-ebff13266b07.png',
    description: 'Connect other compatible measurement devices.',
    connectInstructions: 'Follow the manufacturer\'s instructions to connect via Bluetooth.',
    measuredParameters: ['Varies by device'],
    connectionType: 'manual'
  }
];

// Helper function to find platform by ID
export const getPlatformById = (id: string): WearablePlatformInfo | undefined => {
  return WEARABLE_PLATFORMS.find(platform => platform.id === id);
};

// Helper function to find device by ID
export const getDeviceById = (id: string): MeasurementDeviceInfo | undefined => {
  return MEASUREMENT_DEVICES.find(device => device.id === id);
};
