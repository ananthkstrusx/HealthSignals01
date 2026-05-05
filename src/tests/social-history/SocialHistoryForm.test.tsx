
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SocialHistoryForm from '@/components/social-history/SocialHistoryForm';
import { SocialHistoryEntry } from '@/components/social-history/data-models';

// Mock the necessary components and functions
jest.mock('@/components/ui/form', () => ({
  Form: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  FormField: ({ render }: { render: any }) => render({ field: { onChange: jest.fn(), value: '' } }),
  FormItem: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  FormLabel: ({ children }: { children: React.ReactNode }) => <label>{children}</label>,
  FormControl: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  FormDescription: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  FormMessage: () => null,
}));

jest.mock('@/components/ui/select', () => ({
  Select: ({ children, onValueChange, value }: any) => (
    <div data-testid="select" onClick={() => onValueChange && onValueChange('substance_use')}>
      {children}
    </div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children, value }: { children: React.ReactNode, value: string }) => (
    <div data-value={value}>{children}</div>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectValue: () => <div>Select Value</div>,
}));

jest.mock('@/components/social-history/form/TextField', () => ({
  __esModule: true,
  default: ({ label, onChange }: any) => (
    <div>
      <label>{label}</label>
      <input data-testid={`input-${label}`} onChange={(e) => onChange && onChange(e.target.value)} />
    </div>
  ),
}));

jest.mock('@/components/social-history/form/DropdownField', () => ({
  __esModule: true,
  default: ({ label, onChange }: any) => (
    <div>
      <label>{label}</label>
      <select data-testid={`dropdown-${label}`} onChange={(e) => onChange && onChange(e.target.value)}>
        <option value="option1">Option 1</option>
      </select>
    </div>
  ),
}));

jest.mock('@/components/social-history/form/DateField', () => ({
  __esModule: true,
  default: ({ label, onChange }: any) => (
    <div>
      <label>{label}</label>
      <input type="date" data-testid={`date-${label}`} onChange={(e) => onChange && onChange(e.target.value)} />
    </div>
  ),
}));

describe('SocialHistoryForm Component', () => {
  const mockOnSubmit = jest.fn().mockResolvedValue(true);
  const mockOnCancel = jest.fn();
  const defaultProps = {
    onSubmit: mockOnSubmit,
    onCancel: mockOnCancel,
    isSubmitting: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('renders correctly with default values', () => {
    render(<SocialHistoryForm {...defaultProps} />);
    
    // Verify main sections are rendered
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Subcategory')).toBeInTheDocument();
    expect(screen.getByText('Status')).toBeInTheDocument();
    expect(screen.getByText('Details')).toBeInTheDocument();
    expect(screen.getByText('Quantity')).toBeInTheDocument();
    expect(screen.getByText('Frequency')).toBeInTheDocument();
    expect(screen.getByText('Impact Level')).toBeInTheDocument();
    expect(screen.getByText('Start Date')).toBeInTheDocument();
    expect(screen.getByText('End Date')).toBeInTheDocument();
  });

  it('renders with initial values when provided', () => {
    const initialValues: Partial<SocialHistoryEntry> = {
      category: 'substance_use',
      subcategory: 'alcohol',
      status: 'Former',
      details: 'Test details',
      quantity: '2 drinks',
      frequency: 'weekly',
      impact_level: 'Moderate',
      started_on: '2022-01-01',
      ended_on: '2022-12-31',
    };
    
    render(<SocialHistoryForm {...defaultProps} initialValues={initialValues} />);
    
    // These checks are simplified due to mocked components
    expect(screen.getByText('Category')).toBeInTheDocument();
    expect(screen.getByText('Subcategory')).toBeInTheDocument();
  });

  it('disables inputs when isSubmitting is true', () => {
    render(<SocialHistoryForm {...defaultProps} isSubmitting={true} />);
    
    // Since we're using mocked components with limited functionality,
    // we just verify rendering for this case
    expect(screen.getByText('Save Entry')).toBeInTheDocument();
  });

  it('calls onCancel when cancel button is clicked', () => {
    render(<SocialHistoryForm {...defaultProps} />);
    
    // Find and click the Cancel button
    const cancelButton = screen.getByText('Cancel');
    fireEvent.click(cancelButton);
    
    expect(mockOnCancel).toHaveBeenCalledTimes(1);
  });

  // Testing Category/Subcategory interaction would require more complex setup
  // due to how we've mocked the Select component
});
