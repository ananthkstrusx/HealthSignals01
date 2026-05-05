
import React from 'react';
import { Label } from "@/components/ui/label";
import { Currency } from 'lucide-react';
import { CurrencyInfo } from '@/types/regional-settings';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface CurrencySelectorProps {
  selectedCurrency: string | undefined;
  onCurrencyChange: (value: string) => void;
  disabled: boolean;
  availableCurrencies: CurrencyInfo[];
}

const CurrencySelector: React.FC<CurrencySelectorProps> = ({
  selectedCurrency,
  onCurrencyChange,
  disabled,
  availableCurrencies
}) => {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Currency className="h-4 w-4 text-muted-foreground" />
        <Label htmlFor="currency">Currency</Label>
      </div>
      <Select
        value={selectedCurrency}
        onValueChange={onCurrencyChange}
        disabled={disabled}
      >
        <SelectTrigger className="w-full">
          <SelectValue placeholder="Select a currency" />
        </SelectTrigger>
        <SelectContent>
          <SelectGroup>
            <SelectLabel>Currencies</SelectLabel>
            {availableCurrencies.map((currency) => (
              <SelectItem key={currency.code} value={currency.code}>
                {currency.code} - {currency.name} ({currency.symbol})
              </SelectItem>
            ))}
          </SelectGroup>
        </SelectContent>
      </Select>
      <div className="text-sm text-muted-foreground">
        Select your preferred currency
      </div>
    </div>
  );
};

export default CurrencySelector;
