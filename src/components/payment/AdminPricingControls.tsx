
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';
import { usePaymentIntegration } from '@/hooks/usePaymentIntegration';
import { DollarSign, Save, RefreshCw } from 'lucide-react';

interface AdminPricingControlsProps {
  userRegion?: string;
  userCountry?: string;
}

const AdminPricingControls: React.FC<AdminPricingControlsProps> = ({ 
  userRegion = 'Asia', 
  userCountry = 'IN' 
}) => {
  const { toast } = useToast();
  const {
    services,
    updateServicePricing,
    updateServiceAvailability,
    getPricingForService,
    loading
  } = usePaymentIntegration();

  const [editingPrices, setEditingPrices] = useState<Record<string, number>>({});

  const handlePriceUpdate = async (serviceId: string, newPrice: number) => {
    try {
      // Get existing pricing info to maintain currency and billing_period
      const existingPricing = getPricingForService(serviceId, userRegion, userCountry);
      
      await updateServicePricing(serviceId, {
        price: newPrice,
        currency: existingPricing?.currency || (userCountry === 'IN' ? 'INR' : 'USD'),
        billing_period: existingPricing?.billing_period || 'monthly',
        region: userRegion,
        country: userCountry
      });
      
      toast({
        title: 'Price Updated',
        description: `Service pricing updated for ${userRegion}${userCountry ? ` - ${userCountry}` : ''}`,
      });
      
      // Clear editing state
      setEditingPrices(prev => {
        const newState = { ...prev };
        delete newState[serviceId];
        return newState;
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update pricing',
        variant: 'destructive'
      });
    }
  };

  const handleAvailabilityToggle = async (serviceId: string, isActive: boolean) => {
    try {
      await updateServiceAvailability(serviceId, isActive);
      toast({
        title: 'Availability Updated',
        description: `Service ${isActive ? 'enabled' : 'disabled'} successfully`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'Failed to update service availability',
        variant: 'destructive'
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <RefreshCw className="h-4 w-4 animate-spin mr-2" />
        Loading pricing controls...
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Pricing Controls</h3>
        <Badge variant="outline">
          {userRegion}{userCountry ? ` - ${userCountry}` : ''}
        </Badge>
      </div>
      
      <div className="grid gap-4">
        {services.map((service) => {
          const currentPricing = getPricingForService(service.id, userRegion, userCountry);
          const editingPrice = editingPrices[service.id];
          
          return (
            <Card key={service.id} className="p-4">
              <div className="flex items-center justify-between">
                <div className="flex-1">
                  <h4 className="font-medium">{service.service_name}</h4>
                  <p className="text-sm text-gray-600">{service.description}</p>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4" />
                    {editingPrice !== undefined ? (
                      <div className="flex items-center gap-2">
                        <Input
                          type="number"
                          value={editingPrice}
                          onChange={(e) => setEditingPrices(prev => ({
                            ...prev,
                            [service.id]: parseFloat(e.target.value) || 0
                          }))}
                          className="w-24"
                          step="0.01"
                        />
                        <Button
                          size="sm"
                          onClick={() => handlePriceUpdate(service.id, editingPrice)}
                        >
                          <Save className="h-3 w-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingPrices(prev => {
                            const newState = { ...prev };
                            delete newState[service.id];
                            return newState;
                          })}
                        >
                          Cancel
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="font-medium">
                          {currentPricing?.currency_symbol}{currentPricing?.price || 'N/A'}
                        </span>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setEditingPrices(prev => ({
                            ...prev,
                            [service.id]: currentPricing?.price || 0
                          }))}
                        >
                          Edit
                        </Button>
                      </div>
                    )}
                  </div>
                  
                  <Select
                    value={service.is_active ? 'active' : 'inactive'}
                    onValueChange={(value) => handleAvailabilityToggle(service.id, value === 'active')}
                  >
                    <SelectTrigger className="w-32">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default AdminPricingControls;
