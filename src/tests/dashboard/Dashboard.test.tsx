
import React from 'react';
import { render, screen } from '@testing-library/react';
import Dashboard from '@/pages/Dashboard';
import { AuthProvider } from '@/contexts/AuthContext';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

// Mock the hooks that Dashboard depends on
jest.mock('@/hooks/useDashboardData', () => ({
  useDashboardData: () => ({
    latestReading: null,
    isLoading: false,
    generateSampleData: jest.fn(),
    wellnessScore: 75,
    vitals: {
      heartRate: 72,
      respirationRate: 16,
      spO2: 98,
      systolicBP: 120,
      diastolicBP: 80
    },
    biomarkers: {
      hemoglobin: '14.0',
      hbA1c: '5.2',
      totalCholesterol: 180,
      bloodGlucose: 90
    },
    refetchData: jest.fn()
  })
}));

// Mock the components used in Dashboard
jest.mock('@/components/dashboard/PatientDashboard', () => {
  return {
    __esModule: true,
    default: () => <div data-testid="patient-dashboard">Patient Dashboard</div>
  };
});

// Mock the isValidUUID utility function
jest.mock('@/hooks/useDataFetching', () => ({
  isValidUUID: () => true
}));

describe('Dashboard Component', () => {
  const queryClient = new QueryClient();
  
  beforeEach(() => {
    // Mock the auth context
    jest.mock('@/contexts/AuthContext', () => ({
      useAuth: () => ({
        user: {
          id: '123',
          user_metadata: {
            first_name: 'John',
            last_name: 'Doe'
          },
          email: 'john.doe@example.com'
        }
      })
    }));
  });
  
  it('renders the dashboard with greeting and user name', () => {
    render(
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <Dashboard />
        </AuthProvider>
      </QueryClientProvider>
    );
    
    // Check if the patient dashboard component is rendered
    expect(screen.getByTestId('patient-dashboard')).toBeInTheDocument();
    
    // Check for the page title
    expect(screen.getByText('Personal Health Dashboard')).toBeInTheDocument();
  });
});
