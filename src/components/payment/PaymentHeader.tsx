
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Globe, DollarSign, ShoppingCart } from 'lucide-react';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';

interface PaymentHeaderProps {
  cartItemCount: number;
  onOpenCart: () => void;
}

const PaymentHeader: React.FC<PaymentHeaderProps> = ({ cartItemCount, onOpenCart }) => {
  const { settings } = useRegionalSettings();

  return (
    <>
      <div className="flex justify-between items-start">
        <div className="text-center space-y-2 flex-1">
          <h1 className="text-3xl font-bold">Healthcare Services & AI Solutions</h1>
          <p className="text-muted-foreground max-w-2xl mx-auto">
            Comprehensive range of AI-powered healthcare services, telemedicine consultations, and wellness programs.
            Pricing is automatically adjusted for your region. Use the toggle to control service availability.
          </p>
        </div>
        
        <Button
          variant="outline"
          onClick={onOpenCart}
          className="relative"
        >
          <ShoppingCart className="h-4 w-4 mr-2" />
          Cart
          {cartItemCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 text-xs flex items-center justify-center">
              {cartItemCount}
            </Badge>
          )}
        </Button>
      </div>

      {settings && (
        <Card className="bg-muted/50">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Your Location Settings
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-4">
              <Badge variant="outline" className="flex items-center gap-1">
                <DollarSign className="h-3 w-3" />
                {settings.currency}
              </Badge>
              <Badge variant="outline">
                {settings.region}
              </Badge>
              {settings.country && (
                <Badge variant="outline">
                  {settings.country}
                </Badge>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </>
  );
};

export default PaymentHeader;
