import { ReactNode, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { Navigate, useNavigate } from 'react-router-dom';
import { Lock, LoaderCircle, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { subscriptionAPI } from '@/services/subscriptionService';
import TrialModal from './TrialModal';

interface Props {
  require: 'active' | 'classic' | 'premium';
  children: ReactNode;
}

export const SubscriptionGate = ({ require, children }: Props) => {
    const { subscription, refreshSubscription, isLoading, user, logout } = useAuth();
  const navigate = useNavigate();
  const [retrying, setRetrying] = useState(false);

  if (isLoading) {
    return (
      <main className="min-h-[100dvh] bg-gray-50 flex items-center justify-center p-6" aria-live="polite">
        <div className="flex items-center gap-3 text-sm text-gray-600">
          <LoaderCircle className="h-5 w-5 animate-spin text-teal-700" />
          Checking your access…
        </div>
      </main>
    );
  }

  if (!user) return <Navigate to="/login" replace />;

  if (!subscription) {
    return (
      <main className="min-h-[100dvh] bg-gray-50 flex items-center justify-center p-6">
        <section className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-7 text-center shadow-sm">
          <RefreshCw className="mx-auto mb-4 h-8 w-8 text-teal-700" />
          <h1 className="text-lg font-semibold text-gray-900">Access status unavailable</h1>
          <p className="mt-2 text-sm text-gray-600">
            We couldn’t load your plan status. Check your connection and try again.
          </p>
          <Button
            className="mt-5 min-h-11 w-full rounded-xl bg-teal-700 text-white hover:bg-teal-800"
            disabled={retrying}
            onClick={async () => {
              setRetrying(true);
              try { await refreshSubscription(); } finally { setRetrying(false); }
            }}
          >
            {retrying ? 'Checking…' : 'Try again'}
          </Button>
        </section>
      </main>
    );
  }

  // Direct patient who hasn't started their trial yet
  if (subscription.is_trial && subscription.trial_activated === false) {
    return (
      <>
        {children}
        <TrialModal
          open
          onStartTrial={async () => {
            await subscriptionAPI.startTrial();
            await refreshSubscription();
          }}
        />
      </>
    );
  }

  const blocked =
    require === 'active' ? !subscription.is_active :
    require === 'classic' ? !subscription.has_classic_access :
    require === 'premium' ? !subscription.has_premium_access : false;

  if (!blocked) return <>{children}</>;

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-6">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 max-w-sm w-full p-8 text-center">
        <div className="w-16 h-16 bg-teal-50 rounded-full flex items-center justify-center mx-auto mb-4">
          <Lock className="w-7 h-7 text-teal-600" />
        </div>
        <h2 className="text-xl font-semibold text-gray-900 mb-2">
          {subscription.status === 'expired' && subscription.is_trial
            ? 'Your free trial has ended'
            : 'Premium feature'}
        </h2>
        <p className="text-gray-500 text-sm mb-6">
          {subscription.status === 'expired' && subscription.is_trial
            ? 'Your free trial has expired. Upgrade to keep monitoring your health.'
            : require === 'premium'
              ? 'This feature is available on the Premium plan. Upgrade to unlock it.'
              : 'This feature is available on the Classic plan and above. Upgrade to unlock it.'}
        </p>
        <Button
          className="w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl"
          onClick={() => navigate('/subscription/upgrade')}
        >
          View Plans
        </Button>
        <button
          className="mt-3 text-sm text-gray-400 hover:text-gray-600"
          onClick={async () => {
            if (require !== 'active') {
              // Soft gate: they can go back to the dashboard
              navigate('/dashboard');
            } else {
              // Hard gate: they are locked out of the dashboard, so they must log out
              await logout();
              navigate('/login');
            }
          }}
        >
          {require !== 'active' ? 'Back to dashboard' : 'Sign out'}
        </button>
      </div>
    </div>
  );
};
