import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/context/AuthContext';
import { subscriptionAPI } from '@/services/subscriptionService';

const DISMISS_KEY = 'subscription_inactive_modal_dismissed';

/**
 * Global paywall for backend-enforced subscription checks.
 *
 * The API middleware returns HTTP 402 for patient-role requests once the
 * plan lapses. apiClient dispatches a `subscription-inactive` window event;
 * this component refreshes subscription state and shows an upgrade prompt
 * once per browser session (mirroring the mobile app's paywall suppression).
 */
const SubscriptionInactiveModal = () => {
  const { user, subscription, refreshSubscription } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const isPatient = user?.role === 'patient' || user?.role === 'direct_patient';

  // Re-arm the prompt whenever the subscription becomes active again
  // (e.g. after a successful renewal), and close it if it already is.
  useEffect(() => {
    if (subscription?.is_active) {
      sessionStorage.removeItem(DISMISS_KEY);
      setOpen(false);
    }
  }, [subscription?.is_active]);

  useEffect(() => {
    const handler = async () => {
      if (!isPatient) return;
      // Fetch fresh status directly — context state updates asynchronously.
      const status = await subscriptionAPI.getStatus().catch(() => null);
      refreshSubscription();
      if (status?.is_active) return;
      if (sessionStorage.getItem(DISMISS_KEY)) return;
      setOpen(true);
    };
    window.addEventListener('subscription-inactive', handler);
    return () => window.removeEventListener('subscription-inactive', handler);
  }, [isPatient, refreshSubscription]);

  if (!open || !isPatient) return null;

  const dismiss = () => {
    sessionStorage.setItem(DISMISS_KEY, '1');
    setOpen(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="subscription-inactive-title"
    >
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 max-w-sm w-full p-8 text-center">
        <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7 text-teal-600" />
        </div>
        <h2 id="subscription-inactive-title" className="text-xl font-semibold text-gray-900 mb-2">
          {subscription?.status === 'expired' && subscription?.is_trial
            ? 'Your free trial has ended'
            : 'Subscription inactive'}
        </h2>
        <p className="text-gray-500 text-sm mb-6">
          {subscription?.status === 'expired' && subscription?.is_trial
            ? 'Your free trial has expired. Upgrade to keep monitoring your health.'
            : 'Your plan is no longer active. Renew to continue using this feature.'}
        </p>
        <Button
          className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
          onClick={() => {
            dismiss();
            navigate('/subscription/upgrade');
          }}
        >
          View Plans
        </Button>
        <button
          className="mt-3 text-sm text-gray-400 hover:text-gray-600"
          onClick={dismiss}
        >
          Not now
        </button>
      </div>
    </div>
  );
};

export default SubscriptionInactiveModal;
