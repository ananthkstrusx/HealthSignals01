
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import SocialHistoryForm from '@/components/social-history/SocialHistoryForm';
import CategorySubcategorySection from '@/components/social-history/form/CategorySubcategorySection';
import QuantityFrequencySection from '@/components/social-history/form/QuantityFrequencySection';
import DateSection from '@/components/social-history/form/DateSection';
import FormActions from '@/components/social-history/form/FormActions';

// Mock the necessary components and functions
jest.mock('@/components/ui/form', () => ({
  Form: ({ children }: { children: React.ReactNode }) => <div data-testid="form">{children}</div>,
}));

jest.mock('@/components/ui/select', () => ({
  Select: ({ children, onValueChange, value, disabled }: any) => (
    <div data-testid="select" data-value={value} data-disabled={disabled}>
      <button onClick={() => onValueChange && onValueChange('substance_use')}>{children}</button>
    </div>
  ),
  SelectContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectItem: ({ children, value }: { children: React.ReactNode, value: string }) => (
    <div data-value={value}>{children}</div>
  ),
  SelectTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  SelectValue: ({ placeholder }: { placeholder: string }) => <div>{placeholder}</div>,
}));

jest.mock('@/components/social-history/form/TextField', () => ({
  __esModule: true,
  default: ({ label, onChange, value, disabled }: any) => (
    <div>
      <label>{label}</label>
      <input 
        data-testid={`input-${label}`} 
        value={value || ''} 
        disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.value)} 
      />
    </div>
  ),
}));

jest.mock('@/components/social-history/form/DropdownField', () => ({
  __esModule: true,
  default: ({ label, onChange, value, disabled }: any) => (
    <div>
      <label>{label}</label>
      <select 
        data-testid={`dropdown-${label}`} 
        value={value || ''} 
        disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.value)}
      >
        <option value="Current">Current</option>
        <option value="Former">Former</option>
      </select>
    </div>
  ),
}));

jest.mock('@/components/social-history/form/DateField', () => ({
  __esModule: true,
  default: ({ label, onChange, value, disabled }: any) => (
    <div>
      <label>{label}</label>
      <input 
        type="date" 
        data-testid={`date-${label}`} 
        value={value || ''} 
        disabled={disabled}
        onChange={(e) => onChange && onChange(e.target.value)} 
      />
    </div>
  ),
}));

jest.mock('@/components/ui/separator', () => ({
  Separator: () => <hr data-testid="separator" />,
}));

describe('Refactored Social History Form Components', () => {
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

  describe('CategorySubcategorySection', () => {
    it('renders category and subcategory dropdowns', () => {
      const mockOnCategoryChange = jest.fn();
      const mockOnSubcategoryChange = jest.fn();
      
      render(
        <CategorySubcategorySection
          category="substance_use"
          subcategory="tobacco"
          onCategoryChange={mockOnCategoryChange}
          onSubcategoryChange={mockOnSubcategoryChange}
          isSubmitting={false}
        />
      );

      expect(screen.getByText('Category')).toBeInTheDocument();
      expect(screen.getByText('Subcategory')).toBeInTheDocument();
    });

    it('handles category changes correctly', () => {
      const mockOnCategoryChange = jest.fn();
      const mockOnSubcategoryChange = jest.fn();
      
      render(
        <CategorySubcategorySection
          category="substance_use"
          subcategory="tobacco"
          onCategoryChange={mockOnCategoryChange}
          onSubcategoryChange={mockOnSubcategoryChange}
          isSubmitting={false}
        />
      );

      // The select mock will trigger the change when clicked
      const categorySelect = screen.getAllByTestId('select')[0];
      fireEvent.click(categorySelect.querySelector('button')!);
      
      expect(mockOnCategoryChange).toHaveBeenCalledWith('substance_use');
    });
  });

  describe('QuantityFrequencySection', () => {
    it('renders quantity and frequency fields', () => {
      const mockOnQuantityChange = jest.fn();
      const mockOnFrequencyChange = jest.fn();
      
      render(
        <QuantityFrequencySection
          quantity=""
          frequency=""
          subcategory="tobacco"
          onQuantityChange={mockOnQuantityChange}
          onFrequencyChange={mockOnFrequencyChange}
          isSubmitting={false}
        />
      );

      expect(screen.getByText('Quantity')).toBeInTheDocument();
      expect(screen.getByText('Frequency')).toBeInTheDocument();
    });

    it('shows appropriate placeholder for tobacco subcategory', () => {
      const mockOnQuantityChange = jest.fn();
      const mockOnFrequencyChange = jest.fn();
      
      render(
        <QuantityFrequencySection
          quantity=""
          frequency=""
          subcategory="tobacco_smoking"
          onQuantityChange={mockOnQuantityChange}
          onFrequencyChange={mockOnFrequencyChange}
          isSubmitting={false}
        />
      );

      const quantityInput = screen.getByTestId('input-Quantity');
      expect(quantityInput.getAttribute('placeholder')).toContain('pack');
    });
  });

  describe('DateSection', () => {
    it('renders start date and end date fields', () => {
      const mockOnStartDateChange = jest.fn();
      const mockOnEndDateChange = jest.fn();
      
      render(
        <DateSection
          startDate=""
          endDate=""
          onStartDateChange={mockOnStartDateChange}
          onEndDateChange={mockOnEndDateChange}
          isSubmitting={false}
        />
      );

      expect(screen.getByText('Start Date')).toBeInTheDocument();
      expect(screen.getByText('End Date')).toBeInTheDocument();
    });
  });

  describe('FormActions', () => {
    it('renders cancel and save buttons', () => {
      const mockOnCancel = jest.fn();
      
      render(
        <FormActions
          onCancel={mockOnCancel}
          isSubmitting={false}
        />
      );

      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.getByText('Save Entry')).toBeInTheDocument();
    });

    it('shows loading state when submitting', () => {
      const mockOnCancel = jest.fn();
      
      render(
        <FormActions
          onCancel={mockOnCancel}
          isSubmitting={true}
        />
      );

      expect(screen.getByText('Saving...')).toBeInTheDocument();
    });

    it('calls onCancel when cancel button is clicked', () => {
      const mockOnCancel = jest.fn();
      
      render(
        <FormActions
          onCancel={mockOnCancel}
          isSubmitting={false}
        />
      );

      fireEvent.click(screen.getByText('Cancel'));
      expect(mockOnCancel).toHaveBeenCalledTimes(1);
    });
  });

  describe('SocialHistoryForm Integration', () => {
    it('renders all sections correctly', () => {
      render(<SocialHistoryForm {...defaultProps} />);
      
      // Check that all main sections are present
      expect(screen.getByText('Category')).toBeInTheDocument();
      expect(screen.getByText('Status')).toBeInTheDocument();
      expect(screen.getByText('Details')).toBeInTheDocument();
      expect(screen.getByText('Quantity')).toBeInTheDocument();
      expect(screen.getByText('Impact Level')).toBeInTheDocument();
      expect(screen.getByText('Cancel')).toBeInTheDocument();
      expect(screen.getByText('Save Entry')).toBeInTheDocument();
    });

    it('handles form submission correctly', async () => {
      render(<SocialHistoryForm {...defaultProps} />);
      
      const saveButton = screen.getByText('Save Entry');
      fireEvent.click(saveButton);
      
      await waitFor(() => {
        expect(mockOnSubmit).toHaveBeenCalled();
      });
    });

    it('renders with initial values when provided', () => {
      const initialValues = {
        category: 'lifestyle' as const,
        subcategory: 'physical_activity' as const,
        status: 'Current',
        details: 'Regular exercise',
        quantity: '30 minutes',
        frequency: 'Daily',
        impact_level: 'High',
        started_on: '2024-01-01',
        ended_on: '',
      };
      
      render(<SocialHistoryForm {...defaultProps} initialValues={initialValues} />);
      
      // Verify that the form is rendered with initial values
      expect(screen.getByDisplayValue('Regular exercise')).toBeInTheDocument();
      expect(screen.getByDisplayValue('30 minutes')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Daily')).toBeInTheDocument();
    });

    it('supports lifestyle category entries', () => {
      const initialValues = {
        category: 'lifestyle' as const,
        subcategory: 'physical_activity' as const,
        status: 'Current',
        details: 'Regular gym sessions',
      };
      
      render(<SocialHistoryForm {...defaultProps} initialValues={initialValues} />);
      
      // This should not throw any errors now that lifestyle is supported
      expect(screen.getByText('Category')).toBeInTheDocument();
      expect(screen.getByDisplayValue('Regular gym sessions')).toBeInTheDocument();
    });
  });
});
