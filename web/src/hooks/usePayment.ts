import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { openRazorpay } from '../services/payments';
import { reportPaymentFailure, verifyPayment, type CreatedOrder } from '../services/orders';
import { useAuth } from '../store/auth';
import { useCart } from '../store/cart';
import { useUI } from '../store/ui';

/**
 * Opens Razorpay for a created order, then hands the signed response to the server.
 * Only the server's verification can mark an order as paid; the order page shows its status.
 */
export function usePayment() {
  const navigate = useNavigate();
  const [phase, setPhase] = useState<'idle' | 'paying' | 'verifying'>('idle');

  const pay = async (created: CreatedOrder, opts: { clearCartOnSuccess: boolean }) => {
    const user = useAuth.getState().user;
    const profile = useAuth.getState().profile;
    const orderId = created.order.id;
    setPhase('paying');
    try {
      const result = await openRazorpay({
        keyId: created.payment.key_id,
        orderId: created.payment.razorpay_order_id,
        amountPaise: created.payment.amount_paise,
        currency: created.payment.currency,
        name: created.payment.name,
        description: `Order ${orderId.slice(0, 8).toUpperCase()}`,
        prefill: { name: profile?.full_name ?? undefined, email: user?.email ?? undefined, contact: profile?.phone ?? undefined },
        onFailure: (r) => {
          void reportPaymentFailure(orderId, { code: r.error.code, description: r.error.description, payment_id: r.error.metadata?.payment_id }).catch(() => {});
        },
      });
      if (result === 'dismissed') {
        setPhase('idle');
        useUI.getState().toast('Payment was not completed. Your order is saved and you can pay from your orders.', 'info');
        navigate(`/orders/${orderId}`);
        return;
      }
      setPhase('verifying');
      try {
        await verifyPayment(orderId, result);
      } catch {
        // The order page keeps checking with the server (webhooks may confirm it shortly).
      }
      if (opts.clearCartOnSuccess) useCart.getState().clear();
      navigate(`/orders/${orderId}?confirm=1`);
    } catch (e) {
      setPhase('idle');
      useUI.getState().toast(e instanceof Error ? e.message : 'The payment window could not be opened.', 'error');
    }
  };
  return { pay, phase };
}
