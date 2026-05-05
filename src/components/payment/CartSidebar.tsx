
import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ShoppingCart, Trash2, CreditCard, Gift, Clock } from 'lucide-react';
import { CartItem } from '@/types/payment';

interface CartSidebarProps {
  cartItems: CartItem[];
  onRemoveItem: (serviceId: string) => void;
  onCheckout: () => void;
  onSuperUserOverride?: () => void;
  isSuperUser?: boolean;
  isOpen: boolean;
  onClose: () => void;
}

const CartSidebar: React.FC<CartSidebarProps> = ({
  cartItems,
  onRemoveItem,
  onCheckout,
  onSuperUserOverride,
  isSuperUser = false,
  isOpen,
  onClose
}) => {
  const totalAmount = cartItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const trialCount = cartItems.filter(item => item.is_trial).length;
  const currency = cartItems.length > 0 ? cartItems[0].currency : 'USD';
  const currencySymbol = cartItems.length > 0 ? cartItems[0].currency_symbol : '$';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex justify-end" onClick={onClose}>
      <Card className="w-96 h-full rounded-none" onClick={(e) => e.stopPropagation()}>
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            Shopping Cart
            {trialCount > 0 && (
              <Badge variant="secondary" className="ml-2 flex items-center gap-1">
                <Gift className="h-3 w-3" />
                {trialCount} Trial{trialCount > 1 ? 's' : ''}
              </Badge>
            )}
          </CardTitle>
          <Button variant="ghost" size="sm" onClick={onClose}>×</Button>
        </CardHeader>
        
        <CardContent className="flex flex-col h-full">
          {cartItems.length === 0 ? (
            <div className="flex-1 flex items-center justify-center text-muted-foreground">
              <div className="text-center">
                <ShoppingCart className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Your cart is empty</p>
              </div>
            </div>
          ) : (
            <>
              <div className="flex-1 space-y-4 overflow-y-auto">
                {cartItems.map((item) => (
                  <div key={item.serviceId} className="border rounded-lg p-3">
                    <div className="flex justify-between items-start mb-2">
                      <h4 className="font-medium text-sm">{item.serviceName}</h4>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => onRemoveItem(item.serviceId)}
                        className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                    
                    {item.is_trial && (
                      <div className="mb-2">
                        <Badge variant="outline" className="text-green-600 border-green-300 flex items-center gap-1 w-fit">
                          <Clock className="h-3 w-3" />
                          {item.trial_duration_days}-day trial
                        </Badge>
                      </div>
                    )}
                    
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-muted-foreground">
                        Qty: {item.quantity}
                      </span>
                      <div className="text-right">
                        <div className="font-semibold">
                          {item.is_trial && item.price === 0 ? (
                            <span className="text-green-600">FREE</span>
                          ) : (
                            `${currencySymbol}${(item.price * item.quantity).toFixed(2)}`
                          )}
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {item.billing_period === 'one_time' ? 'One-time' : 
                           item.billing_period === 'monthly' ? 'Monthly' : 'Yearly'}
                        </Badge>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="border-t pt-4 space-y-4">
                <div className="flex justify-between items-center text-lg font-semibold">
                  <span>Total:</span>
                  <span>
                    {totalAmount === 0 ? 'FREE' : `${currencySymbol}${totalAmount.toFixed(2)} ${currency}`}
                  </span>
                </div>
                
                {trialCount > 0 && (
                  <div className="text-xs text-green-600 font-medium">
                    You have {trialCount} trial{trialCount > 1 ? 's' : ''} that will convert to paid after the trial period
                  </div>
                )}
                
                <Separator />
                
                <div className="space-y-2">
                  <Button 
                    onClick={onCheckout}
                    className="w-full flex items-center gap-2"
                    disabled={cartItems.length === 0}
                  >
                    <CreditCard className="h-4 w-4" />
                    {totalAmount === 0 ? 'Start Trials' : 'Proceed to Checkout'}
                  </Button>
                  
                  {isSuperUser && (
                    <Button
                      variant="outline"
                      onClick={onSuperUserOverride}
                      className="w-full border-orange-300 text-orange-600 hover:bg-orange-50"
                    >
                      Super User Override
                    </Button>
                  )}
                </div>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default CartSidebar;
