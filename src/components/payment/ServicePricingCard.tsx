
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Check, Settings, Edit, Save, X, ShoppingCart, Crown, Package, Clock, Gift } from 'lucide-react';
import { ServiceWithPricing, PricingInfo, BillingPeriod, PricingUpdateData } from '@/types/payment';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';

interface ServicePricingCardProps {
  service: ServiceWithPricing;
  pricing: PricingInfo | null;
  onAddToCart?: (serviceId: string, isTrialMode?: boolean) => void;
  onAvailabilityToggle?: (serviceId: string, isOffered: boolean) => Promise<boolean>;
  onPricingUpdate?: (serviceId: string, pricingData: PricingUpdateData) => Promise<boolean>;
  onStartTrial?: (serviceId: string) => Promise<boolean>;
  getServiceAvailability?: (serviceId: string) => boolean;
  featured?: boolean;
  isAdmin?: boolean;
  isSuperUser?: boolean;
  bundleServices?: ServiceWithPricing[];
}

const ServicePricingCard: React.FC<ServicePricingCardProps> = ({
  service,
  pricing,
  onAddToCart,
  onAvailabilityToggle,
  onPricingUpdate,
  onStartTrial,
  getServiceAvailability,
  featured = false,
  isAdmin = false,
  isSuperUser = false,
  bundleServices = []
}) => {
  const { settings } = useRegionalSettings();
  
  // Use getServiceAvailability if provided, otherwise fall back to service.is_active
  const serviceAvailability = getServiceAvailability ? getServiceAvailability(service.id) : service.is_active;
  const [isOffered, setIsOffered] = useState(serviceAvailability);
  const [isEditing, setIsEditing] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [availableBundleServices, setAvailableBundleServices] = useState<string[]>([]);
  const [editedPricing, setEditedPricing] = useState({
    price: pricing?.price || 0,
    currency: pricing?.currency || settings?.currency || 'INR',
    billing_period: pricing?.billing_period || 'monthly'
  });

  // Update isOffered when serviceAvailability changes
  useEffect(() => {
    setIsOffered(serviceAvailability);
  }, [serviceAvailability]);

  // Update available bundle services when service availability changes
  useEffect(() => {
    if (service.service_type === 'bundle') {
      const activeServices = service.bundle_services.filter(serviceId => {
        const bundleService = bundleServices.find(s => s.id === serviceId);
        if (getServiceAvailability) {
          return getServiceAvailability(serviceId);
        }
        return bundleService?.is_active;
      });
      setAvailableBundleServices(activeServices);
    }
  }, [service, bundleServices, getServiceAvailability]);

  // Update edited pricing when regional settings change
  useEffect(() => {
    if (pricing && settings) {
      setEditedPricing({
        price: pricing.price,
        currency: pricing.currency,
        billing_period: pricing.billing_period
      });
    }
  }, [pricing, settings]);

  const handleAddToCart = (isTrialMode = false) => {
    if (onAddToCart && (isOffered || isSuperUser)) {
      onAddToCart(service.id, isTrialMode);
    }
  };

  const handleStartTrial = async () => {
    if (onStartTrial) {
      const success = await onStartTrial(service.id);
      if (success) {
        handleAddToCart(true);
      }
    }
  };

  const handleSuperUserAccess = () => {
    console.log('Super user accessing service:', service.id);
  };

  const handleToggle = async (checked: boolean) => {
    if (onAvailabilityToggle) {
      const success = await onAvailabilityToggle(service.id, checked);
      if (success) {
        setIsOffered(checked);
      }
    } else {
      setIsOffered(checked);
    }
  };

  const handleSaveEdit = async () => {
    if (!onPricingUpdate) {
      console.log('Saving pricing update:', editedPricing);
      setIsEditing(false);
      return;
    }

    setIsUpdating(true);
    try {
      const success = await onPricingUpdate(service.id, {
        price: editedPricing.price,
        currency: editedPricing.currency,
        billing_period: editedPricing.billing_period as BillingPeriod,
        region: settings?.region || 'Asia',
        country: settings?.country || 'India'
      });

      if (success) {
        setIsEditing(false);
      }
    } catch (error) {
      console.error('Error updating pricing:', error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleCancelEdit = () => {
    setEditedPricing({
      price: pricing?.price || 0,
      currency: pricing?.currency || settings?.currency || 'INR',
      billing_period: pricing?.billing_period || 'monthly'
    });
    setIsEditing(false);
  };

  const formatPrice = (price: number, currency: string, symbol: string) => {
    return `${symbol}${price.toFixed(2)} ${currency}`;
  };

  const getServiceTypeColor = (type: string) => {
    switch (type) {
      case 'ai_service':
        return 'bg-blue-100 text-blue-800';
      case 'teleconsult':
        return 'bg-green-100 text-green-800';
      case 'bundle':
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Get available currencies based on user's country - restrict to local currency only
  const getAvailableCurrencies = () => {
    if (settings?.country === 'IN') {
      return [{ value: 'INR', label: 'INR (₹)' }];
    } else if (settings?.country === 'US') {
      return [{ value: 'USD', label: 'USD ($)' }];
    } else if (settings?.country === 'GB') {
      return [{ value: 'GBP', label: 'GBP (£)' }];
    } else if (settings?.country === 'JP') {
      return [{ value: 'JPY', label: 'JPY (¥)' }];
    } else if (settings?.country === 'AU') {
      return [{ value: 'AUD', label: 'AUD (A$)' }];
    } else if (settings?.country === 'CA') {
      return [{ value: 'CAD', label: 'CAD (C$)' }];
    }
    
    // Default fallback - show user's current currency only
    const defaultCurrency = settings?.currency || 'INR';
    const currencySymbol = settings?.currency === 'INR' ? '₹' : '$';
    return [{ value: defaultCurrency, label: `${defaultCurrency} (${currencySymbol})` }];
  };

  const isBundle = service.service_type === 'bundle';
  const hasTrialAvailable = pricing?.trial_available && !isSuperUser;
  const canAddToCart = isOffered || isSuperUser;

  return (
    <Card className={`relative ${featured ? 'border-primary shadow-lg' : ''} ${!isOffered ? 'opacity-75' : ''} ${isBundle ? 'border-2 border-purple-200' : ''}`}>
      {featured && (
        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
          <Badge className="bg-primary text-primary-foreground">Most Popular</Badge>
        </div>
      )}
      
      {isBundle && (
        <div className="absolute -top-3 right-4">
          <Badge className="bg-purple-600 text-white flex items-center gap-1">
            <Package className="h-3 w-3" />
            Bundle
          </Badge>
        </div>
      )}

      {hasTrialAvailable && (
        <div className="absolute -top-3 left-4">
          <Badge className="bg-green-600 text-white flex items-center gap-1">
            <Gift className="h-3 w-3" />
            Trial Available
          </Badge>
        </div>
      )}
      
      <CardHeader>
        <div className="flex justify-between items-start">
          <div className="flex-1">
            <div className="flex items-center justify-between mb-2">
              <CardTitle className="text-xl">{service.service_name}</CardTitle>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsEditing(!isEditing)}
                    className="h-8 w-8 p-0"
                    disabled={isUpdating}
                  >
                    <Edit className="h-4 w-4" />
                  </Button>
                )}
                <Settings className="h-4 w-4 text-muted-foreground" />
                <Switch
                  checked={isOffered}
                  onCheckedChange={handleToggle}
                  aria-label="Toggle service availability"
                  disabled={!isAdmin}
                />
              </div>
            </div>
            <CardDescription className="mt-2">{service.description}</CardDescription>
          </div>
        </div>
        
        <div className="flex items-center gap-2 flex-wrap">
          <Badge className={getServiceTypeColor(service.service_type)}>
            {service.service_type.replace('_', ' ').toUpperCase()}
          </Badge>
          <Badge variant={isOffered ? 'default' : 'secondary'}>
            {isOffered ? 'Available' : 'Not Offered'}
          </Badge>
          {isBundle && (
            <Badge variant="outline" className="text-purple-600 border-purple-300">
              {availableBundleServices.length}/{service.bundle_services.length} Services Active
            </Badge>
          )}
          {hasTrialAvailable && (
            <Badge variant="outline" className="text-green-600 border-green-300 flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {pricing.trial_duration_days}-day trial
            </Badge>
          )}
        </div>
        
        {pricing && (
          <div className="mt-4">
            {isEditing && isAdmin ? (
              <div className="space-y-3 p-3 bg-gray-50 rounded-lg">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor="price" className="text-xs">Price</Label>
                    <Input
                      id="price"
                      type="number"
                      step="0.01"
                      value={editedPricing.price}
                      onChange={(e) => setEditedPricing({
                        ...editedPricing,
                        price: parseFloat(e.target.value) || 0
                      })}
                      className="h-8"
                    />
                  </div>
                  <div>
                    <Label htmlFor="currency" className="text-xs">Currency</Label>
                    <Select
                      value={editedPricing.currency}
                      onValueChange={(value) => setEditedPricing({
                        ...editedPricing,
                        currency: value
                      })}
                    >
                      <SelectTrigger className="h-8">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {getAvailableCurrencies().map((currency) => (
                          <SelectItem key={currency.value} value={currency.value}>
                            {currency.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label htmlFor="billing" className="text-xs">Billing Period</Label>
                  <Select
                    value={editedPricing.billing_period}
                    onValueChange={(value) => setEditedPricing({
                      ...editedPricing,
                      billing_period: value as BillingPeriod
                    })}
                  >
                    <SelectTrigger className="h-8">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="one_time">One-time</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                      <SelectItem value="yearly">Yearly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleSaveEdit}
                    className="h-7 px-2"
                    disabled={isUpdating}
                  >
                    <Save className="h-3 w-3 mr-1" />
                    {isUpdating ? 'Saving...' : 'Save'}
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCancelEdit}
                    className="h-7 px-2"
                    disabled={isUpdating}
                  >
                    <X className="h-3 w-3 mr-1" />
                    Cancel
                  </Button>
                </div>
              </div>
            ) : (
              <>
                <div className="text-3xl font-bold">
                  {formatPrice(pricing.price, pricing.currency, pricing.currency_symbol)}
                </div>
                <div className="text-sm text-muted-foreground">
                  {pricing.billing_period === 'one_time' ? 'One-time payment' : 
                   pricing.billing_period === 'monthly' ? 'Per month' : 'Per year'}
                </div>
                {pricing.country && (
                  <div className="text-xs text-muted-foreground mt-1">
                    Available in {pricing.country}
                  </div>
                )}
                {isBundle && (
                  <div className="text-xs text-green-600 mt-1 font-medium">
                    Save 25% compared to individual services
                  </div>
                )}
                {hasTrialAvailable && (
                  <div className="text-xs text-blue-600 mt-1 font-medium flex items-center gap-1">
                    <Gift className="h-3 w-3" />
                    {pricing.trial_duration_days}-day free trial available
                  </div>
                )}
              </>
            )}
          </div>
        )}
      </CardHeader>
      
      <CardContent>
        {service.features && service.features.length > 0 && (
          <div className="space-y-2 mb-6">
            <h4 className="font-medium">Features included:</h4>
            <ul className="space-y-1">
              {service.features.map((feature, index) => (
                <li key={index} className="flex items-center text-sm">
                  <Check className="h-4 w-4 text-green-500 mr-2 flex-shrink-0" />
                  {feature}
                </li>
              ))}
            </ul>
          </div>
        )}

        {isBundle && availableBundleServices.length !== service.bundle_services.length && (
          <div className="mb-6 p-3 bg-amber-50 border border-amber-200 rounded-lg">
            <p className="text-sm text-amber-800">
              <strong>Note:</strong> Some services in this bundle are currently unavailable. 
              Bundle includes {availableBundleServices.length} of {service.bundle_services.length} services.
            </p>
          </div>
        )}
        
        <div className="space-y-2">
          {hasTrialAvailable && (
            <Button 
              onClick={handleStartTrial}
              className="w-full flex items-center gap-2 bg-green-600 hover:bg-green-700"
              disabled={!canAddToCart}
            >
              <Gift className="h-4 w-4" />
              Start {pricing.trial_duration_days}-Day Free Trial
            </Button>
          )}
          
          <Button 
            onClick={() => handleAddToCart(false)}
            className="w-full flex items-center gap-2"
            variant={featured ? 'default' : 'outline'}
            disabled={!pricing || (!canAddToCart)}
          >
            <ShoppingCart className="h-4 w-4" />
            {!canAddToCart && !isSuperUser ? 'Not Available' : 
             !pricing ? 'Pricing Not Available' : 'Add to Cart'}
          </Button>
          
          {isSuperUser && !isOffered && (
            <Button
              onClick={handleSuperUserAccess}
              variant="outline"
              className="w-full border-orange-300 text-orange-600 hover:bg-orange-50 flex items-center gap-2"
            >
              <Crown className="h-4 w-4" />
              Super User Access
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ServicePricingCard;
