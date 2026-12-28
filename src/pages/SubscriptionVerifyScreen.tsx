import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { subscriptionAPI } from '@/services/subscriptionService';
import { CheckCircle2, Clock, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const POLL_INTERVAL_MS = 3000;
const POLL_TIMEOUT_MS = 90_000;

export default function SubscriptionVerifyScreen() {
  const navigate = useNavigate();
  const { refreshSubscription } = useAuth();
  const [state, setState] = useState<'waiting' | 'activating' | 'success'>('waiting');
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    const startedAt = Date.now();

    const check = async () => {
      try {
        const sub = await subscriptionAPI.getStatus();
        if (!sub.is_trial && sub.is_active) {
          if (timerRef.current) clearInterval(timerRef.current);
          await refreshSubscription();
          setState('success');
          return;
        }
      } catch {
        // transient error — keep polling
      }
      if (Date.now() - startedAt > POLL_TIMEOUT_MS) {
        if (timerRef.current) clearInterval(timerRef.current);
        setState('activating');
      }
    };

    check();
    timerRef.current = setInterval(check, POLL_INTERVAL_MS);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [refreshSubscription]);

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 max-w-sm w-full p-8 text-center">
        {state !== 'success' && (
          <>
            <Loader2 className="w-12 h-12 text-teal-500 animate-spin mx-auto mb-4" />
            <h2 className="text-lg font-semibold text-gray-900">
              {state === 'waiting' ? 'Confirming your payment…' : 'Activating your plan…'}
            </h2>
            <p className="text-gray-500 text-sm mt-2">
              {state === 'waiting'
                ? 'Please wait, do not close this page.'
                : 'Your payment was received. Activation can take a minute — pull to refresh or check back shortly.'}
            </p>
          </>
        )}
        {state === 'success' && (
          <>
            <CheckCircle2 className="w-14 h-14 text-teal-500 mx-auto mb-4" />
            <h2 className="text-xl font-bold text-gray-900 mb-2">You're all set!</h2>
            <p className="text-gray-500 text-sm mb-6">Your subscription is now active. Enjoy full access.</p>
            <Button
              className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
              onClick={() => navigate('/dashboard')}
            >
              Go to Dashboard
            </Button>
          </>
        )}
        {state === 'activating' && (
          <div className="mt-4 flex flex-col gap-3">
            <Button
              variant="outline"
              className="w-full rounded-xl"
              onClick={async () => {
                await refreshSubscription();
                const sub = await subscriptionAPI.getStatus();
                if (!sub.is_trial && sub.is_active) setState('success');
              }}
            >
              <Clock className="w-4 h-4 mr-2" /> Check again
            </Button>
            <Button
              variant="ghost"
              className="w-full rounded-xl text-gray-500"
              onClick={() => navigate('/dashboard')}
            >
              Go to Dashboard
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
