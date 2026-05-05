
import { useToast } from '@/hooks/use-toast';
import { PricingUpdateData } from '@/types/payment';

export const usePaymentHandlers = (
  updateServicePricing: any,
  startTrial: any
) => {
  const { toast } = useToast();

  const handleStartTrial = async (serviceId: string) => {
    return await startTrial(serviceId);
  };

  const handlePricingUpdate = async (serviceId: string, pricingData: PricingUpdateData) => {
    return await updateServicePricing(serviceId, pricingData);
  };

  return {
    handleStartTrial,
    handlePricingUpdate
  };
};
