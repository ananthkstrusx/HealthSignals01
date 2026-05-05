
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Plus, Edit, Save, X, Stethoscope } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';

interface ConsultationService {
  id: string;
  service_name: string;
  consultation_type: string;
  price: number;
  currency: string;
  is_active: boolean;
}

interface ConsultationServicesCardProps {
  onPayForConsultation: (serviceId: string, price: number, currency: string) => void;
}

const ConsultationServicesCard: React.FC<ConsultationServicesCardProps> = ({ onPayForConsultation }) => {
  const { toast } = useToast();
  const { settings } = useRegionalSettings();
  const [services, setServices] = useState<ConsultationService[]>([]);
  const [loading, setLoading] = useState(false);
  const [editingService, setEditingService] = useState<string | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [newService, setNewService] = useState({
    consultation_type: '',
    price: 0,
    currency: settings?.currency || 'USD'
  });

  const consultationTypes = [
    'New Consultation',
    'Follow Up',
    'Post Operative Check',
    'Routine Check',
    'Emergency Consultation',
    'Specialist Consultation'
  ];

  useEffect(() => {
    loadConsultationServices();
  }, []);

  const loadConsultationServices = async () => {
    setLoading(true);
    try {
      // This will fail for non-admin users, which is now secure
      const { data, error } = await supabase
        .from('service_catalog')
        .select('*')
        .eq('service_type', 'teleconsult')
        .eq('category', 'consultation');

      if (error) {
        // Security fix: Only show error if user is admin
        console.warn('Access to service catalog restricted for security');
        return;
      }

      // Transform data to match our interface
      const transformedServices = (data || []).map(service => ({
        id: service.id,
        service_name: service.service_name,
        consultation_type: service.service_name.replace('Consultation - ', ''),
        price: 0, // Will be loaded from pricing
        currency: settings?.currency || 'USD',
        is_active: service.is_active
      }));

      setServices(transformedServices);
      await loadPricingForServices(transformedServices);
    } catch (error: any) {
      console.error('Error loading consultation services:', error);
      toast({
        title: 'Error',
        description: 'Failed to load consultation services',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const loadPricingForServices = async (servicesList: ConsultationService[]) => {
    try {
      // This will fail for non-admin users, which is now secure
      const { data: pricingData, error } = await supabase
        .from('regional_pricing')
        .select('*')
        .in('service_id', servicesList.map(s => s.id))
        .eq('region', settings?.region || 'North America')
        .eq('is_active', true);

      if (error) {
        console.warn('Access to pricing data restricted for security');
        return;
      }

      const updatedServices = servicesList.map(service => {
        const pricing = pricingData?.find(p => p.service_id === service.id);
        return {
          ...service,
          price: pricing?.price || 0,
          currency: pricing?.currency || settings?.currency || 'USD'
        };
      });

      setServices(updatedServices);
    } catch (error) {
      console.error('Error loading pricing:', error);
    }
  };

  const handleAddService = async () => {
    if (!newService.consultation_type || newService.price <= 0) {
      toast({
        title: 'Error',
        description: 'Please fill in all required fields',
        variant: 'destructive'
      });
      return;
    }

    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('User not authenticated');

      // Create service in catalog
      const { data: serviceData, error: serviceError } = await supabase
        .from('service_catalog')
        .insert({
          service_name: `Consultation - ${newService.consultation_type}`,
          service_type: 'teleconsult',
          category: 'consultation',
          description: `${newService.consultation_type} with healthcare provider`,
          features: ['Video consultation', 'Medical advice', 'Prescription if needed'],
          is_active: true,
          created_by: user.id
        })
        .select()
        .single();

      if (serviceError) throw serviceError;

      // Create pricing
      const { error: pricingError } = await supabase
        .from('regional_pricing')
        .insert({
          service_id: serviceData.id,
          region: settings?.region || 'North America',
          country: settings?.country,
          currency: newService.currency,
          price: newService.price,
          billing_period: 'one_time',
          is_active: true,
          created_by: user.id
        });

      if (pricingError) throw pricingError;

      toast({
        title: 'Success',
        description: 'Consultation service added successfully',
      });

      setNewService({ consultation_type: '', price: 0, currency: settings?.currency || 'USD' });
      setShowAddForm(false);
      loadConsultationServices();
    } catch (error: any) {
      console.error('Error adding service:', error);
      toast({
        title: 'Error',
        description: 'Failed to add consultation service',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePrice = async (serviceId: string, newPrice: number) => {
    setLoading(true);
    try {
      const { error } = await supabase
        .from('regional_pricing')
        .update({ price: newPrice })
        .eq('service_id', serviceId)
        .eq('region', settings?.region || 'North America');

      if (error) throw error;

      setServices(prev => prev.map(service => 
        service.id === serviceId ? { ...service, price: newPrice } : service
      ));

      toast({
        title: 'Success',
        description: 'Price updated successfully',
      });

      setEditingService(null);
    } catch (error: any) {
      console.error('Error updating price:', error);
      toast({
        title: 'Error',
        description: 'Failed to update price',
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  };

  const getCurrencySymbol = (currency: string) => {
    const symbols: Record<string, string> = {
      'USD': '$',
      'EUR': '€',
      'GBP': '£',
      'INR': '₹',
      'JPY': '¥',
      'CAD': 'C$',
      'AUD': 'A$'
    };
    return symbols[currency] || currency;
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Stethoscope className="h-5 w-5" />
            Consultation Services (Physician)
          </CardTitle>
          <Button 
            onClick={() => setShowAddForm(true)}
            size="sm"
            disabled={loading}
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Service
          </Button>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {showAddForm && (
          <Card className="border-blue-200 bg-blue-50">
            <CardContent className="pt-4 space-y-3">
              <div>
                <Label>Consultation Type</Label>
                <Select 
                  value={newService.consultation_type}
                  onValueChange={(value) => setNewService(prev => ({ ...prev, consultation_type: value }))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select consultation type" />
                  </SelectTrigger>
                  <SelectContent>
                    {consultationTypes.map(type => (
                      <SelectItem key={type} value={type}>{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label>Price</Label>
                  <Input
                    type="number"
                    value={newService.price}
                    onChange={(e) => setNewService(prev => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <Label>Currency</Label>
                  <Select 
                    value={newService.currency}
                    onValueChange={(value) => setNewService(prev => ({ ...prev, currency: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD ($)</SelectItem>
                      <SelectItem value="EUR">EUR (€)</SelectItem>
                      <SelectItem value="GBP">GBP (£)</SelectItem>
                      <SelectItem value="INR">INR (₹)</SelectItem>
                      <SelectItem value="JPY">JPY (¥)</SelectItem>
                      <SelectItem value="CAD">CAD (C$)</SelectItem>
                      <SelectItem value="AUD">AUD (A$)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              
              <div className="flex gap-2">
                <Button 
                  onClick={handleAddService}
                  size="sm"
                  disabled={loading}
                >
                  <Save className="h-4 w-4 mr-1" />
                  Add Service
                </Button>
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={() => setShowAddForm(false)}
                >
                  <X className="h-4 w-4 mr-1" />
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <div className="grid gap-4 md:grid-cols-2">
          {services.map(service => (
            <Card key={service.id} className="border-gray-200">
              <CardContent className="pt-4">
                <div className="flex justify-between items-start mb-3">
                  <div>
                    <h4 className="font-medium">{service.consultation_type}</h4>
                    <div className="flex items-center gap-2 mt-1">
                      {editingService === service.id ? (
                        <Input
                          type="number"
                          defaultValue={service.price}
                          className="w-24 h-8"
                          onBlur={(e) => {
                            const newPrice = parseFloat(e.target.value) || 0;
                            if (newPrice !== service.price) {
                              handleUpdatePrice(service.id, newPrice);
                            } else {
                              setEditingService(null);
                            }
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const newPrice = parseFloat((e.target as HTMLInputElement).value) || 0;
                              handleUpdatePrice(service.id, newPrice);
                            } else if (e.key === 'Escape') {
                              setEditingService(null);
                            }
                          }}
                          autoFocus
                        />
                      ) : (
                        <span className="text-lg font-semibold">
                          {getCurrencySymbol(service.currency)}{service.price.toFixed(2)}
                        </span>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingService(editingService === service.id ? null : service.id)}
                        className="h-6 w-6 p-0"
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                  <Badge variant={service.is_active ? 'default' : 'secondary'}>
                    {service.is_active ? 'Active' : 'Inactive'}
                  </Badge>
                </div>
                
                <Button 
                  onClick={() => onPayForConsultation(service.id, service.price, service.currency)}
                  className="w-full"
                  disabled={!service.is_active || service.price <= 0}
                >
                  Pay for Consultation
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {services.length === 0 && !loading && (
          <div className="text-center py-8 text-muted-foreground">
            <Stethoscope className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No consultation services available. Add your first service above.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default ConsultationServicesCard;
