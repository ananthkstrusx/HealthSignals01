
import { EMRIntegrationInfo } from '@/types/emr';

export const EMR_SYSTEMS: EMRIntegrationInfo[] = [
  {
    id: 'epic',
    name: 'Epic',
    type: 'epic',
    logo: '/placeholder.svg',
    description: 'Epic Systems is one of the largest providers of health information technology, used primarily by large U.S. hospitals and health systems.',
    apiDocUrl: 'https://open.epic.com/Interface/FHIR',
    supportUrl: 'https://open.epic.com/',
    capabilities: ['Patient Data', 'Clinical Documents', 'Scheduling', 'Medications', 'Lab Results'],
    authType: 'oauth',
    apiSettings: {
      fields: [
        {
          name: 'Client ID',
          key: 'client_id',
          type: 'text',
          required: true,
          placeholder: 'Your Epic Client ID'
        },
        {
          name: 'Client Secret',
          key: 'client_secret',
          type: 'password',
          required: true,
          placeholder: 'Your Epic Client Secret'
        },
        {
          name: 'API Endpoint',
          key: 'api_url',
          type: 'url',
          required: true,
          placeholder: 'https://fhir.epic.com/interconnect-fhir-oauth/api/FHIR/R4'
        }
      ]
    }
  },
  {
    id: 'cerner',
    name: 'Cerner',
    type: 'cerner',
    logo: '/placeholder.svg',
    description: 'Cerner Corporation is a supplier of health information technology services, devices, and hardware.',
    apiDocUrl: 'https://docs.oracle.com/en/industries/health-sciences/cerner/fhir-api.html',
    supportUrl: 'https://docs.oracle.com/en/industries/health-sciences/cerner/',
    capabilities: ['Patient Data', 'Clinical Documents', 'Medications', 'Lab Results'],
    authType: 'oauth',
    apiSettings: {
      fields: [
        {
          name: 'Client ID',
          key: 'client_id',
          type: 'text',
          required: true,
          placeholder: 'Your Cerner Client ID'
        },
        {
          name: 'Client Secret',
          key: 'client_secret',
          type: 'password',
          required: true,
          placeholder: 'Your Cerner Client Secret'
        },
        {
          name: 'FHIR Endpoint',
          key: 'api_url',
          type: 'url',
          required: true,
          placeholder: 'https://fhir-myrecord.cerner.com/dstu2'
        }
      ]
    }
  },
  {
    id: 'allscripts',
    name: 'Allscripts',
    type: 'allscripts',
    logo: '/placeholder.svg',
    description: 'Allscripts Healthcare Solutions is a provider of healthcare information technology solutions.',
    apiDocUrl: 'https://developer.allscripts.com/',
    supportUrl: 'https://developer.allscripts.com/support',
    capabilities: ['Patient Data', 'Clinical Documents', 'Prescriptions'],
    authType: 'credentials',
    apiSettings: {
      fields: [
        {
          name: 'Username',
          key: 'username',
          type: 'text',
          required: true,
          placeholder: 'Your Allscripts Username'
        },
        {
          name: 'Password',
          key: 'password',
          type: 'password',
          required: true,
          placeholder: 'Your Allscripts Password'
        },
        {
          name: 'App Name',
          key: 'app_name',
          type: 'text',
          required: true,
          placeholder: 'Your Allscripts Application Name'
        },
        {
          name: 'API URL',
          key: 'api_url',
          type: 'url',
          required: true,
          placeholder: 'https://yourallscriptsinstance.com/Unity/UnityService.svc'
        }
      ]
    }
  },
  {
    id: 'meditech',
    name: 'MEDITECH',
    type: 'meditech',
    logo: '/placeholder.svg',
    description: 'Medical Information Technology, Inc., commonly known as MEDITECH, is a Massachusetts-based software and service company.',
    apiDocUrl: 'https://ehr.meditech.com/meditech-greenfield-apis',
    supportUrl: 'https://ehr.meditech.com/support',
    capabilities: ['Patient Data', 'Clinical Documents', 'Scheduling'],
    authType: 'oauth',
    apiSettings: {
      fields: [
        {
          name: 'Client ID',
          key: 'client_id',
          type: 'text',
          required: true,
          placeholder: 'Your MEDITECH Client ID'
        },
        {
          name: 'Client Secret',
          key: 'client_secret',
          type: 'password',
          required: true,
          placeholder: 'Your MEDITECH Client Secret'
        },
        {
          name: 'API Endpoint',
          key: 'api_url',
          type: 'url',
          required: true,
          placeholder: 'https://api.meditech.com/greenfield/fhir'
        }
      ]
    }
  },
  {
    id: 'athenahealth',
    name: 'athenahealth',
    type: 'athenahealth',
    logo: '/placeholder.svg',
    description: 'athenahealth, Inc. is a private American company that provides network-enabled services for healthcare and point-of-care mobile apps.',
    apiDocUrl: 'https://docs.athenahealth.com/',
    supportUrl: 'https://docs.athenahealth.com/api',
    capabilities: ['Patient Data', 'Scheduling', 'Billing', 'Clinical Documents'],
    authType: 'api_key',
    apiSettings: {
      fields: [
        {
          name: 'API Key',
          key: 'api_key',
          type: 'password',
          required: true,
          placeholder: 'Your athenahealth API Key'
        },
        {
          name: 'Practice ID',
          key: 'practice_id',
          type: 'text',
          required: true,
          placeholder: 'Your athenahealth Practice ID'
        },
        {
          name: 'API Version',
          key: 'api_version',
          type: 'text',
          required: false,
          placeholder: 'v1',
          description: 'API version to use'
        }
      ]
    }
  },
  {
    id: 'nextgen',
    name: 'NextGen',
    type: 'nextgen',
    logo: '/placeholder.svg',
    description: 'NextGen Healthcare provides electronic health record software and practice management systems.',
    apiDocUrl: 'https://www.nextgen.com/products-and-services/integration-solutions',
    supportUrl: 'https://www.nextgen.com/support',
    capabilities: ['Patient Data', 'Clinical Documents', 'Scheduling', 'Billing'],
    authType: 'credentials',
    apiSettings: {
      fields: [
        {
          name: 'Username',
          key: 'username',
          type: 'text',
          required: true,
          placeholder: 'Your NextGen Username'
        },
        {
          name: 'Password',
          key: 'password',
          type: 'password',
          required: true,
          placeholder: 'Your NextGen Password'
        },
        {
          name: 'Server URL',
          key: 'server_url',
          type: 'url',
          required: true,
          placeholder: 'https://yournextgeninstance.com/api'
        }
      ]
    }
  },
  {
    id: 'eclinicalworks',
    name: 'eClinicalWorks',
    type: 'eclinicalworks',
    logo: '/placeholder.svg',
    description: 'eClinicalWorks is a Massachusetts-based company that sells electronic medical record, practice management and personal health record software.',
    apiDocUrl: 'https://www.eclinicalworks.com/products-services/eclinicalworks-fhir-cloud/',
    supportUrl: 'https://www.eclinicalworks.com/customer-support/',
    capabilities: ['Patient Data', 'Clinical Documents', 'Scheduling'],
    authType: 'oauth',
    apiSettings: {
      fields: [
        {
          name: 'Client ID',
          key: 'client_id',
          type: 'text',
          required: true,
          placeholder: 'Your eClinicalWorks Client ID'
        },
        {
          name: 'Client Secret',
          key: 'client_secret',
          type: 'password',
          required: true,
          placeholder: 'Your eClinicalWorks Client Secret'
        },
        {
          name: 'FHIR Endpoint',
          key: 'api_url',
          type: 'url',
          required: true,
          placeholder: 'https://fhir.eclinicalworks.com/fhir-gateway'
        }
      ]
    }
  },
  {
    id: 'abha',
    name: 'ABHA (Ayushman Bharat Health Account)',
    type: 'abha',
    logo: '/placeholder.svg',
    description: 'ABHA is India\'s national digital health ID system under Ayushman Bharat Digital Mission, enabling secure access to health records and interoperability across healthcare providers.',
    apiDocUrl: 'https://abdm.gov.in/abdm/docs',
    supportUrl: 'https://abdm.gov.in/support',
    capabilities: ['Patient Data', 'Health Records', 'Digital Health ID', 'PHR Integration', 'Provider Registry', 'Consent Management'],
    authType: 'oauth',
    apiSettings: {
      fields: [
        {
          name: 'ABHA Client ID',
          key: 'client_id',
          type: 'text',
          required: true,
          placeholder: 'Your ABHA Client ID from ABDM Gateway',
          description: 'Client ID provided by ABDM Gateway for your Forecura Platform integration'
        },
        {
          name: 'ABHA Client Secret',
          key: 'client_secret',
          type: 'password',
          required: true,
          placeholder: 'Your ABHA Client Secret',
          description: 'Client Secret for ABDM authentication'
        },
        {
          name: 'ABDM Gateway URL',
          key: 'gateway_url',
          type: 'url',
          required: true,
          placeholder: 'https://dev.abdm.gov.in/gateway',
          description: 'ABDM Gateway endpoint URL (dev/sandbox/production)'
        },
        {
          name: 'Healthcare Provider ID',
          key: 'provider_id',
          type: 'text',
          required: true,
          placeholder: 'Your HIP/HIU Registration ID',
          description: 'Health Information Provider/User ID registered with ABDM'
        },
        {
          name: 'Facility ID',
          key: 'facility_id',
          type: 'text',
          required: false,
          placeholder: 'Your Facility ID',
          description: 'Optional: Specific facility ID if multiple facilities under provider'
        }
      ]
    }
  },
  {
    id: 'other',
    name: 'Custom EMR System',
    type: 'other',
    logo: '/placeholder.svg',
    description: 'Connect to a custom or other EMR system not listed.',
    capabilities: ['Custom Integration'],
    authType: 'credentials',
    apiSettings: {
      fields: [
        {
          name: 'System Name',
          key: 'system_name',
          type: 'text',
          required: true,
          placeholder: 'Name of the EMR system'
        },
        {
          name: 'API Endpoint',
          key: 'api_url',
          type: 'url',
          required: true,
          placeholder: 'https://api.youremrsystem.com'
        },
        {
          name: 'Authentication Type',
          key: 'auth_type',
          type: 'text',
          required: true,
          placeholder: 'OAuth, API Key, Basic Auth, etc.'
        },
        {
          name: 'Authentication Key/Token',
          key: 'auth_key',
          type: 'password',
          required: true,
          placeholder: 'Your authentication key or token'
        }
      ]
    }
  }
];
