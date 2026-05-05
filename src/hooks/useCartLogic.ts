
import { useState } from 'react';
import { CartItem } from '@/types/payment';
import { useToast } from '@/hooks/use-toast';

export const useCartLogic = (services: any[]) => {
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const { toast } = useToast();

  const handleAddToCart = (serviceId: string, isTrialMode = false, getPricingForService: any, settings: any) => {
    const service = services.find(s => s.id === serviceId);
    const pricing = getPricingForService(serviceId, settings?.region, settings?.country);
    
    if (!service || !pricing) {
      toast({
        title: 'Error',
        description: 'Service or pricing information not available',
        variant: 'destructive'
      });
      return;
    }

    const existingItem = cartItems.find(item => item.serviceId === serviceId);
    
    if (existingItem) {
      setCartItems(prev => 
        prev.map(item => 
          item.serviceId === serviceId 
            ? { ...item, quantity: item.quantity + 1 }
            : item
        )
      );
    } else {
      const cartItem: CartItem = {
        serviceId: service.id,
        serviceName: service.service_name,
        price: isTrialMode ? (pricing.trial_price || 0) : pricing.price,
        currency: pricing.currency,
        currency_symbol: pricing.currency_symbol,
        billing_period: pricing.billing_period,
        quantity: 1,
        is_trial: isTrialMode,
        trial_duration_days: pricing.trial_duration_days
      };
      setCartItems(prev => [...prev, cartItem]);
    }

    toast({
      title: isTrialMode ? 'Trial Added to Cart' : 'Added to Cart',
      description: `${service.service_name} has been added to your cart${isTrialMode ? ' as a trial' : ''}`,
    });
  };

  const handleRemoveFromCart = (serviceId: string) => {
    setCartItems(prev => prev.filter(item => item.serviceId !== serviceId));
    toast({
      title: 'Removed from Cart',
      description: 'Item has been removed from your cart',
    });
  };

  const handleCheckout = () => {
    toast({
      title: 'Checkout',
      description: 'Redirecting to payment processor...',
    });
    console.log('Processing checkout for items:', cartItems);
  };

  const handleSuperUserOverride = (isSuperUser: boolean) => {
    if (isSuperUser) {
      setCartItems([]);
      setIsCartOpen(false);
      toast({
        title: 'Super User Override',
        description: 'Payment requirement bypassed. Services are now accessible.',
      });
    }
  };

  const cartItemCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  return {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    handleAddToCart,
    handleRemoveFromCart,
    handleCheckout,
    handleSuperUserOverride,
    cartItemCount
  };
};
