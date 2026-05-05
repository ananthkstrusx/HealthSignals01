import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface ConsultationPayment {
  id: string;
  consultation_id?: string;
  payment_method: string;
  amount: number;
  currency: string;
  status: string;
  payment_date: string;
  created_at: string;
  expires_at?: string; // Add expires_at for compatibility
}

/**
 * SECURITY FIX: Replace localStorage payment data with secure server-side storage
 */
export const useConsultationPayments = () => {
  const { user } = useAuth();
  const [payments, setPayments] = useState<ConsultationPayment[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchPayments = async () => {
    if (!user) return;

    try {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('consultation_payments')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (error) {
        setError(error.message);
        return;
      }

      setPayments(data || []);
    } catch (err) {
      setError('Failed to fetch payments');
      console.error('Error fetching payments:', err);
    } finally {
      setLoading(false);
    }
  };

  const addPayment = async (paymentData: Omit<ConsultationPayment, 'id' | 'created_at'>) => {
    if (!user) {
      setError('User not authenticated');
      return false;
    }

    try {
      setError(null);

      const { data, error } = await supabase
        .from('consultation_payments')
        .insert({
          user_id: user.id,
          ...paymentData
        })
        .select()
        .single();

      if (error) {
        setError(error.message);
        return false;
      }

      setPayments(prev => [data, ...prev]);
      return true;
    } catch (err) {
      setError('Failed to add payment');
      console.error('Error adding payment:', err);
      return false;
    }
  };

  const updatePaymentStatus = async (paymentId: string, status: string) => {
    try {
      setError(null);

      const { error } = await supabase
        .from('consultation_payments')
        .update({ status })
        .eq('id', paymentId);

      if (error) {
        setError(error.message);
        return false;
      }

      setPayments(prev => 
        prev.map(payment => 
          payment.id === paymentId ? { ...payment, status } : payment
        )
      );
      return true;
    } catch (err) {
      setError('Failed to update payment status');
      console.error('Error updating payment:', err);
      return false;
    }
  };

  // Legacy compatibility methods for existing components
  const hasValidPayment = (consultationId?: string): boolean => {
    return payments.some(payment => 
      payment.status === 'completed' && 
      (!consultationId || payment.consultation_id === consultationId)
    );
  };

  const recordPayment = async (
    serviceId: string,
    paymentId: string, 
    amount: number,
    currency: string,
    method: string,
    consultationType: string
  ) => {
    const expiresAt = new Date();
    expiresAt.setMonth(expiresAt.getMonth() + 1); // Expire in 1 month
    
    return await addPayment({
      consultation_id: serviceId,
      payment_method: method,
      amount,
      currency,
      status: 'completed',
      payment_date: new Date().toISOString(),
      expires_at: expiresAt.toISOString()
    });
  };

  const getValidPayment = (consultationId?: string): ConsultationPayment | null => {
    return payments.find(payment => 
      payment.status === 'completed' && 
      (!consultationId || payment.consultation_id === consultationId)
    ) || null;
  };

  useEffect(() => {
    if (user) {
      fetchPayments();
    }
  }, [user]);

  return {
    payments,
    loading,
    error,
    addPayment,
    updatePaymentStatus,
    refreshPayments: fetchPayments,
    // Legacy compatibility methods
    hasValidPayment,
    recordPayment,
    getValidPayment
  };
};