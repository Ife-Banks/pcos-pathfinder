import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { ArrowLeft, ArrowRight, Check, Lock, ShieldCheck, Sparkles } from 'lucide-react';
import { Logo } from '@/components/Logo';
import { PaidPlan } from '@/services/subscriptionService';

// Bachs hosted payment links (one fixed-price link per plan)
const PAYMENT_LINKS: Record<PaidPlan, string> = {
  basic: 'https://checkout.bachs.io/pay/pl_2391231a4f69',
  classic: 'https://checkout.bachs.io/pay/pl_30cb6abc91af',
  premium: 'https://checkout.bachs.io/pay/pl_3eb168c17788',
};

type Billing = 'monthly' | 'annual';

const PLANS: {
  id: PaidPlan;
  name: string;
  badge: string;
  popular?: boolean;
  monthly: string;
  annual: string;
  monthlySub: string;
  annualSub: string;
  description: string;
  features: string[];
}[] = [
  {
    id: 'basic',
    name: 'Basic Plan',
    badge: 'Core',
    monthly: '₦2,500',
    annual: '₦2,000',
    monthlySub: '₦2,500 billed every 30 days',
    annualSub: '₦24,000/yr equivalent (20% off)',
    description: 'Core daily hormonal and cycle monitoring for individuals building steady wellness habits.',
    features: [
      'Daily check-ins (morning & evening)',
      'Period & cycle tracking',
      'Personal dashboard & health profile',
      'Daily health tips',
    ],
  },
  {
    id: 'classic',
    name: 'Classic Plan',
    badge: 'Popular',
    popular: true,
    monthly: '₦5,000',
    annual: '₦4,000',
    monthlySub: '₦5,000 billed every 30 days',
    annualSub: '₦48,000/yr equivalent (20% off)',
    description: 'Guided tracking with laboratory and ultrasound uploads plus tailored hormonal nutrition advice.',
    features: [
      'Everything in Basic Plan',
      'Weekly tools (mood, sleep, focus)',
      'Upload of laboratory documents & ultrasound',
      'Nutrition advice & meal guidance',
    ],
  },
  {
    id: 'premium',
    name: 'Premium Plan',
    badge: 'Full AI + Care',
    monthly: '₦7,000',
    annual: '₦5,600',
    monthlySub: '₦7,000 billed every 30 days',
    annualSub: '₦67,200/yr equivalent (20% off)',
    description: 'Complete AI risk stratification, SHAP explainability, condition severity triage, and direct clinician access.',
    features: [
      'Everything in Classic Plan',
      'AI risk score, trend & SHAP explainability',
      'Analysis of severity conditions & triage',
      'Direct consultation with clinicians',
    ],
  },
];

export default function SubscriptionUpgradeScreen() {
  const navigate = useNavigate();
  const { subscription } = useAuth();
  const [billing, setBilling] = useState<Billing>('monthly');
  const isAnnual = billing === 'annual';

  const handleSelect = (planId: PaidPlan) => {
    window.location.href = PAYMENT_LINKS[planId];
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface font-body antialiased">
      <div className="min-h-screen flex flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b border-light-outline-variant/40">
          <div className="max-w-7xl mx-auto px-page-margin h-16 flex items-center justify-between gap-gutter-md">
            <div className="flex items-center gap-gutter-md">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-light-on-surface font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-surface-container-low focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
              >
                <ArrowLeft className="text-title-md" aria-hidden="true" />
                <span>Back</span>
              </button>
              <div className="h-5 w-px bg-light-outline-variant/50" aria-hidden="true" />
              <Logo variant="full" onClick={() => navigate('/welcome')} />
            </div>
            <span className="hidden sm:inline-flex items-center gap-gutter-xs px-3 py-1.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
              <ShieldCheck className="text-body-md" aria-hidden="true" />
              Secure Checkout
            </span>
          </div>
        </header>

        <main className="flex-1 py-10 md:py-12">
          <div className="max-w-7xl mx-auto px-page-margin flex flex-col gap-gutter-xl">

            {/* Hero + billing toggle */}
            <section className="flex flex-col items-center text-center gap-gutter-md max-w-2xl mx-auto">
              {subscription?.is_trial && subscription?.is_active && (
                <p className="font-body text-body-sm text-light-primary font-medium">
                  {subscription.days_remaining} days left in your free trial
                </p>
              )}
              <h1 className="font-headline text-headline-lg text-light-on-surface text-balance">
                Choose the AIMHER Health plan that fits your care
              </h1>
              <p className="font-body text-body-lg text-light-on-surface-variant text-pretty">
                Start with core daily monitoring or unlock lab uploads, AI risk scoring, and direct clinician consultations.
              </p>

              <div className="flex flex-col items-center gap-gutter-sm pt-2">
                <div className="inline-flex items-center p-1 rounded-full bg-light-surface-container border border-light-outline-variant/60" role="group" aria-label="Billing frequency">
                  <button
                    type="button"
                    aria-pressed={!isAnnual}
                    onClick={() => setBilling('monthly')}
                    className={`px-gutter-lg py-2 rounded-full font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                      !isAnnual
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    Monthly
                  </button>
                  <button
                    type="button"
                    aria-pressed={isAnnual}
                    onClick={() => setBilling('annual')}
                    className={`inline-flex items-center gap-gutter-sm px-gutter-lg py-2 rounded-full font-label text-label-lg transition-colors duration-state-change ease-state-change ${
                      isAnnual
                        ? 'bg-light-primary text-light-on-primary'
                        : 'text-light-on-surface-variant hover:text-light-on-surface'
                    }`}
                  >
                    Annual
                    <span className="px-2 py-0.5 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm">
                      Save 20%
                    </span>
                  </button>
                </div>
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  {isAnnual
                    ? 'Annual display shows 20% savings rate · Billed monthly every 30 days.'
                    : 'Billed monthly every 30 days in Nigerian Naira (₦). Cancel anytime.'}
                </p>
              </div>
            </section>

            {/* Plan cards */}
            <section aria-label="Subscription plans" className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg items-stretch">
              {PLANS.map((plan) => (
                <article
                  key={plan.id}
                  className={`h-full bg-light-surface-container-lowest rounded-lg p-gutter-xl flex flex-col justify-between gap-gutter-lg ${
                    plan.popular
                      ? 'border-2 border-light-primary shadow-sm'
                      : 'border border-light-outline-variant/60'
                  }`}
                >
                  <div className="flex flex-col gap-gutter-md">
                    <header className="flex items-center justify-between gap-gutter-sm">
                      <h2 className="font-headline text-headline-md text-light-on-surface">{plan.name}</h2>
                      {plan.popular ? (
                        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-md">
                          <Sparkles className="text-body-md" aria-hidden="true" />
                          {plan.badge}
                        </span>
                      ) : plan.id === 'premium' ? (
                        <span className="px-3 py-1 rounded-full bg-light-primary/10 text-light-primary font-label text-label-md">
                          {plan.badge}
                        </span>
                      ) : (
                        <span className="px-3 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant font-label text-label-md">
                          {plan.badge}
                        </span>
                      )}
                    </header>

                    <div className="flex items-baseline gap-1.5">
                      <span className={`font-headline text-display-lg tabular-nums ${plan.popular ? 'text-light-primary' : 'text-light-on-surface'}`}>
                        {isAnnual ? plan.annual : plan.monthly}
                      </span>
                      <span className="font-body text-body-md text-light-on-surface-variant">/ month</span>
                    </div>
                    <p className="font-body text-body-sm text-light-on-surface-variant">
                      {isAnnual ? plan.annualSub : plan.monthlySub}
                    </p>

                    <p className="font-body text-body-md text-light-on-surface-variant text-pretty">{plan.description}</p>

                    <div className="h-px bg-light-outline-variant/40" aria-hidden="true" />

                    <ul className="flex flex-col gap-gutter-sm font-body text-body-md text-light-on-surface">
                      {plan.features.map((f) => (
                        <li key={f} className="flex items-start gap-gutter-sm">
                          <Check className="text-light-primary text-title-md shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{f}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <footer className="pt-gutter-sm">
                    <button
                      type="button"
                      onClick={() => handleSelect(plan.id)}
                      className="w-full inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-3 rounded-DEFAULT bg-light-primary text-light-on-primary font-label text-label-lg transition-colors duration-state-change ease-state-change hover:bg-light-primary-container focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-light-primary"
                    >
                      <span>Choose {plan.name.replace(' Plan', '')}</span>
                      <ArrowRight className="text-title-md" aria-hidden="true" />
                    </button>
                  </footer>
                </article>
              ))}
            </section>

            {/* Trust strip */}
            <section className="bg-light-surface-container-low border border-light-outline-variant/40 rounded-lg p-gutter-lg flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
              <div className="flex items-center gap-gutter-sm">
                <Lock className="text-light-primary text-title-lg shrink-0" aria-hidden="true" />
                <p className="font-body text-body-sm text-light-on-surface-variant">
                  Payments are processed securely. Your clinical data stays encrypted and private.
                </p>
              </div>
              <span className="font-mono text-mono-md text-light-on-surface-variant shrink-0">
                30-Day Cycle · Instant Activation
              </span>
            </section>
          </div>
        </main>
      </div>
    </div>
  );
}
