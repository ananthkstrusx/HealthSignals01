
import React from 'react';
import { Loader2, CreditCard, Package, ShoppingCart, Shield } from 'lucide-react';
import { usePaymentIntegration } from '@/hooks/usePaymentIntegration';
import { useRegionalSettings } from '@/hooks/useRegionalSettings';
import { useAuth } from '@/contexts/AuthContext';
import { useCartLogic } from '@/hooks/useCartLogic';
import { usePaymentHandlers } from '@/hooks/usePaymentHandlers';
import { SettingsMobileLayout } from '@/components/settings/SettingsMobileLayout';
import PaymentHeader from '@/components/payment/PaymentHeader';
import AdminControls from '@/components/payment/AdminControls';
import ServicesGrid from '@/components/payment/ServicesGrid';
import CartSidebar from '@/components/payment/CartSidebar';

const PaymentIntegration: React.FC = () => {
  const { 
    services, 
    loading, 
    getPricingForService, 
    updateServicePricing, 
    updateServiceAvailability,
    getServiceAvailability,
    startTrial
  } = usePaymentIntegration();
  
  const { settings } = useRegionalSettings();
  const { hasPermission } = useAuth();

  // Check if user is admin or super admin
  const isAdmin = hasPermission(['super_user', 'org_admin']);
  const isSuperUser = hasPermission(['super_user']);

  // Separate services by type
  const bundleServices = services.filter(service => service.service_type === 'bundle');
  const individualServices = services.filter(service => service.service_type !== 'bundle');

  // Custom hooks for cart and payment handling
  const {
    cartItems,
    isCartOpen,
    setIsCartOpen,
    handleAddToCart: addToCart,
    handleRemoveFromCart,
    handleCheckout,
    handleSuperUserOverride,
    cartItemCount
  } = useCartLogic(services);

  const { handleStartTrial, handlePricingUpdate } = usePaymentHandlers(
    updateServicePricing,
    startTrial
  );

  // Wrapper function to pass required parameters to addToCart
  const handleAddToCart = (serviceId: string, isTrialMode = false) => {
    addToCart(serviceId, isTrialMode, getPricingForService, settings);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center h-48">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const badges = [
    { label: 'Secure Payments', variant: 'default' as const, icon: Shield },
    { label: `${bundleServices.length} Bundles`, variant: 'secondary' as const, icon: Package },
    { label: `${cartItemCount} in Cart`, variant: 'outline' as const, icon: ShoppingCart }
  ];

  const headerActions = (
    <PaymentHeader 
      cartItemCount={cartItemCount}
      onOpenCart={() => setIsCartOpen(true)}
    />
  );

  return (
    <SettingsMobileLayout
      title="Payment Services"
      description="Browse and purchase healthcare services with flexible payment options and secure checkout process"
      icon={CreditCard}
      badges={badges}
      headerActions={headerActions}
    >
      <AdminControls isAdmin={isAdmin} />

      <ServicesGrid
        bundleServices={bundleServices}
        individualServices={individualServices}
        onAddToCart={handleAddToCart}
        updateServiceAvailability={updateServiceAvailability}
        handlePricingUpdate={handlePricingUpdate}
        handleStartTrial={handleStartTrial}
        getServiceAvailability={getServiceAvailability}
        getPricingForService={getPricingForService}
        isAdmin={isAdmin}
        isSuperUser={isSuperUser}
        settings={settings}
      />

      <CartSidebar
        cartItems={cartItems}
        onRemoveItem={handleRemoveFromCart}
        onCheckout={handleCheckout}
        onSuperUserOverride={() => handleSuperUserOverride(isSuperUser)}
        isSuperUser={isSuperUser}
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
      />
    </SettingsMobileLayout>
  );
};

export default PaymentIntegration;
