
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, Video, Lock, CheckCircle } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { useConsultationPayments } from '@/hooks/useConsultationPayments';
import ConsultationPaymentGateway from './ConsultationPaymentGateway';

interface ConsultationService {
  id: string;
  service_name: string;
  consultation_type: string;
  price: number;
  currency: string;
  is_active: boolean;
}

interface ConsultationBookingProps {
  availableServices: ConsultationService[];
}

const ConsultationBooking: React.FC<ConsultationBookingProps> = ({
  availableServices
}) => {
  const { toast } = useToast();
  const { hasValidPayment, recordPayment, getValidPayment } = useConsultationPayments();
  const [selectedService, setSelectedService] = useState<ConsultationService | null>(null);
  const [showPaymentGateway, setShowPaymentGateway] = useState(false);
  const [selectedDate, setSelectedDate] = useState('');
  const [selectedTime, setSelectedTime] = useState('');

  const handleServiceSelect = (service: ConsultationService) => {
    if (hasValidPayment(service.id)) {
      setSelectedService(service);
      setShowPaymentGateway(false);
    } else {
      setSelectedService(service);
      setShowPaymentGateway(true);
    }
  };

  const handlePaymentSuccess = async (paymentId: string, serviceId: string) => {
    const service = availableServices.find(s => s.id === serviceId);
    if (!service) return;

    await recordPayment(
      serviceId,
      paymentId,
      service.price,
      service.currency,
      'stripe', // This would be dynamic based on selected gateway
      service.consultation_type
    );

    setShowPaymentGateway(false);
    setSelectedService(service);
    
    toast({
      title: 'Payment Successful',
      description: 'You can now book your consultation appointment.',
    });
  };

  const handleBookConsultation = () => {
    if (!selectedService || !selectedDate || !selectedTime) {
      toast({
        title: 'Missing Information',
        description: 'Please select date and time for your consultation.',
        variant: 'destructive'
      });
      return;
    }

    toast({
      title: 'Consultation Booked',
      description: `Your ${selectedService.consultation_type} is scheduled for ${selectedDate} at ${selectedTime}`,
    });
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

  if (showPaymentGateway && selectedService) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Payment Required</CardTitle>
        </CardHeader>
        <CardContent>
          <ConsultationPaymentGateway
            selectedService={selectedService}
            onPaymentSuccess={handlePaymentSuccess}
            onCancel={() => {
              setShowPaymentGateway(false);
              setSelectedService(null);
            }}
          />
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Available Services */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Video className="h-5 w-5" />
            Available Consultation Services
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2">
            {availableServices.map((service) => {
              const isPaid = hasValidPayment(service.id);
              const payment = getValidPayment(service.id);
              
              return (
                <div
                  key={service.id}
                  className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                    selectedService?.id === service.id
                      ? 'border-united-gold bg-united-navy/5 dark:bg-united-navy/20'
                      : 'border-gray-200 hover:border-gray-300 dark:border-gray-700'
                  }`}
                  onClick={() => handleServiceSelect(service)}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-medium">{service.consultation_type}</h4>
                    <div className="flex items-center gap-2">
                      {isPaid ? (
                        <Badge variant="default" className="bg-united-navy/10 text-united-navy dark:bg-united-gold/20 dark:text-united-gold">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Paid
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="bg-amber-100 text-amber-700">
                          <Lock className="h-3 w-3 mr-1" />
                          Payment Required
                        </Badge>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-lg font-semibold mb-2">
                    {getCurrencySymbol(service.currency)}{service.price.toFixed(2)}
                  </div>
                  
                  {isPaid && payment && (
                    <div className="text-xs text-green-600">
                      Valid until: {new Date(payment.expires_at).toLocaleDateString()}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Booking Form - Only shown if service is selected and paid */}
      {selectedService && hasValidPayment(selectedService.id) && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Book Your {selectedService.consultation_type}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 md:grid-cols-2">
              <div>
                <label className="block text-sm font-medium mb-2">Select Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md"
                  min={new Date().toISOString().split('T')[0]}
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium mb-2">Select Time</label>
                <select
                  value={selectedTime}
                  onChange={(e) => setSelectedTime(e.target.value)}
                  className="w-full p-2 border border-gray-300 rounded-md"
                >
                  <option value="">Choose time...</option>
                  <option value="09:00">09:00 AM</option>
                  <option value="10:00">10:00 AM</option>
                  <option value="11:00">11:00 AM</option>
                  <option value="14:00">02:00 PM</option>
                  <option value="15:00">03:00 PM</option>
                  <option value="16:00">04:00 PM</option>
                </select>
              </div>
            </div>
            
            <Button 
              onClick={handleBookConsultation}
              className="w-full"
              disabled={!selectedDate || !selectedTime}
            >
              <Clock className="h-4 w-4 mr-2" />
              Book Consultation
            </Button>
          </CardContent>
        </Card>
      )}

      {/* Payment Required Notice */}
      {selectedService && !hasValidPayment(selectedService.id) && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="pt-4">
            <div className="flex items-center gap-2 text-amber-700">
              <Lock className="h-4 w-4" />
              <span>Payment is required before booking this consultation</span>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
};

export default ConsultationBooking;
