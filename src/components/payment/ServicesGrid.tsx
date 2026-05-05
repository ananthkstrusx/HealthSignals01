
import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { CreditCard } from 'lucide-react';
import ServicePricingCard from '@/components/payment/ServicePricingCard';
import { ServiceWithPricing, PricingInfo, CartItem, PricingUpdateData } from '@/types/payment';

interface ServicesGridProps {
  bundleServices: ServiceWithPricing[];
  individualServices: ServiceWithPricing[];
  onAddToCart: (serviceId: string, isTrialMode?: boolean) => void;
  updateServiceAvailability: (serviceId: string, isOffered: boolean) => Promise<boolean>;
  handlePricingUpdate: (serviceId: string, pricingData: PricingUpdateData) => Promise<boolean>;
  handleStartTrial: (serviceId: string) => Promise<boolean>;
  getServiceAvailability: (serviceId: string) => boolean;
  getPricingForService: (serviceId: string, userRegion?: string, userCountry?: string) => PricingInfo | null;
  isAdmin: boolean;
  isSuperUser: boolean;
  settings?: any;
}

const ServicesGrid: React.FC<ServicesGridProps> = ({
  bundleServices,
  individualServices,
  onAddToCart,
  updateServiceAvailability,
  handlePricingUpdate,
  handleStartTrial,
  getServiceAvailability,
  getPricingForService,
  isAdmin,
  isSuperUser,
  settings
}) => {
  const allServices = [...bundleServices, ...individualServices];

  if (allServices.length === 0) {
    return (
      <Card>
        <CardContent className="text-center py-12">
          <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
          <h3 className="text-lg font-medium text-muted-foreground mb-2">No Services Available</h3>
          <p className="text-muted-foreground">
            No healthcare services are currently configured. Please add services to the catalog.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <>
      {/* Bundle Services Section */}
      {bundleServices.length > 0 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Bundle Packages</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {bundleServices.map((service) => {
                const pricing = getPricingForService(
                  service.id, 
                  settings?.region, 
                  settings?.country
                );
                
                const featured = service.service_name.includes('Premium');
                
                return (
                  <ServicePricingCard
                    key={service.id}
                    service={service}
                    pricing={pricing}
                    onAddToCart={onAddToCart}
                    onAvailabilityToggle={updateServiceAvailability}
                    onPricingUpdate={handlePricingUpdate}
                    onStartTrial={handleStartTrial}
                    getServiceAvailability={getServiceAvailability}
                    featured={featured}
                    isAdmin={isAdmin}
                    isSuperUser={isSuperUser}
                    bundleServices={individualServices}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Individual Services Section */}
      {individualServices.length > 0 && (
        <div className="space-y-6">
          <div>
            <h2 className="text-2xl font-bold mb-4">Individual Services</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {individualServices.map((service) => {
                const pricing = getPricingForService(
                  service.id, 
                  settings?.region, 
                  settings?.country
                );
                
                const featured = service.service_name.includes('Teleconsultation');
                
                return (
                  <ServicePricingCard
                    key={service.id}
                    service={service}
                    pricing={pricing}
                    onAddToCart={onAddToCart}
                    onAvailabilityToggle={updateServiceAvailability}
                    onPricingUpdate={handlePricingUpdate}
                    onStartTrial={handleStartTrial}
                    getServiceAvailability={getServiceAvailability}
                    featured={featured}
                    isAdmin={isAdmin}
                    isSuperUser={isSuperUser}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default ServicesGrid;
