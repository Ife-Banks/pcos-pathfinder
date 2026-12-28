import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Eye, EyeOff, ArrowLeft, Check, X } from "lucide-react";
import { authAPI } from "@/services/authService";
import { useAuth } from "@/context/AuthContext";
import { Logo } from "@/components/Logo";
import { toast } from "sonner";
import { getSignupErrors, type SignupErrors } from "@/utils/signupErrors";

const SignUpScreen = () => {
  const navigate = useNavigate();
  const { user, accessToken, routeAfterLogin } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [errors, setErrors] = useState<SignupErrors>({});
  const submitting = useRef(false);
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    termsAccepted: false,
  });

  useEffect(() => {
    if (user && accessToken) {
      const dashboardRoute = routeAfterLogin(user);
      navigate(dashboardRoute);
    }
  }, [user, accessToken, navigate, routeAfterLogin]);

  const showErrors = (nextErrors: SignupErrors) => {
    setErrors(nextErrors);
    const firstField = ['name', 'email', 'password', 'confirmPassword', 'terms']
      .find((field) => nextErrors[field as keyof SignupErrors]);
    toast.error(firstField ? 'Please check your signup details' : 'We could not complete signup', {
      id: 'signup-feedback',
      description: firstField ? nextErrors[firstField as keyof SignupErrors] : nextErrors.general,
      duration: 8000,
      closeButton: true,
    });
    requestAnimationFrame(() => document.getElementById(firstField ?? 'signup-error')?.focus());
  };

  const updateField = <K extends keyof typeof form>(field: K, value: typeof form[K]) => {
    setForm((previous) => ({ ...previous, [field]: value }));
    setErrors((previous) => ({ ...previous, [field === 'termsAccepted' ? 'terms' : field]: undefined,
      ...(field === 'password' ? { confirmPassword: undefined } : {}), general: undefined }));
    toast.dismiss('signup-feedback');
  };

  const passwordChecks = [
    { label: "At least 8 characters", met: form.password.length >= 8 },
    {
      label: "Not entirely numbers",
      met: form.password.length > 0 && !/^\d+$/.test(form.password),
    },
  ];
  const showPasswordChecks = form.password.length > 0;
  const confirmPasswordStatus =
    form.confirmPassword.length === 0
      ? null
      : form.password === form.confirmPassword
        ? "match"
        : "mismatch";

  const validateForm = () => {
    const newErrors: SignupErrors = {};

    if (!form.name.trim()) {
      newErrors.name = "Please enter your full name.";
    }

    if (!form.email.trim()) {
      newErrors.email = "Please enter your email address.";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      newErrors.email = "Enter a valid email address, such as name@example.com.";
    }

    if (!form.password) {
      newErrors.password = "Password is required";
    } else if (form.password.length < 8) {
      newErrors.password = "Password must be at least 8 characters";
    } else if (/^\d+$/.test(form.password)) {
      newErrors.password = "Password cannot be entirely numbers";
    }

    if (!form.confirmPassword) {
      newErrors.confirmPassword = "Please re-enter your password to confirm it.";
    } else if (form.password !== form.confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match. Enter the same password in both fields.";
    }

    if (!form.termsAccepted) {
      newErrors.terms = "You must accept the terms and conditions";
    }

    if (Object.keys(newErrors).length) showErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting.current || !validateForm()) return;
    submitting.current = true;
    const email = form.email.trim().toLowerCase();

    try {
      setIsLoading(true);
      setErrors({}); // Clear previous errors

      const result = await authAPI.directRegister({
        full_name: form.name.trim(),
        email,
        password: form.password,
        confirm_password: form.confirmPassword,
      });

      if (result?.status !== 'success' && result?.success !== true) {
        throw { response: { status: 200, data: result } };
      }
      toast.success('Account created', {
        id: 'signup-feedback',
        description: 'Check your email for the verification link. If you cannot find it, check your spam folder.',
        duration: 8000,
        closeButton: true,
      });
      navigate("/verify-email", { state: { email } });
    } catch (err: unknown) {
      showErrors(getSignupErrors(err));
    } finally {
      submitting.current = false;
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col gradient-surface">
      <div className="flex-1 flex flex-col px-6 py-8 max-w-md mx-auto w-full">
        <motion.button
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          onClick={() => navigate("/welcome")}
          className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors mb-8 self-start"
        >
          <ArrowLeft className="h-4 w-4" /> Back
        </motion.button>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Logo variant="circle" className="mb-4" />
          <h1 className="text-2xl font-bold font-display text-foreground">
            Create your account
          </h1>
          <p className="text-muted-foreground mt-1">
            Start your personalized health journey
          </p>
        </motion.div>

        <motion.form
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
          onSubmit={handleSubmit}
          noValidate
          aria-busy={isLoading}
          className="space-y-4 flex-1"
        >
          {/* General error banner */}
          {errors.general && (
            <div id="signup-error" role="alert" tabIndex={-1} className="p-3 rounded-md bg-destructive/10 text-destructive text-sm">
              {errors.general}
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="name">Full Name</Label>
            <Input
              id="name"
              autoComplete="name"
              disabled={isLoading}
              aria-invalid={!!errors.name}
              aria-describedby={errors.name ? 'name-error' : undefined}
              placeholder="Your full name"
              value={form.name}
              onChange={(e) => updateField('name', e.target.value)}
            />
            {errors.name && (
              <p id="name-error" className="text-sm text-destructive">{errors.name}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              autoComplete="email"
              disabled={isLoading}
              aria-invalid={!!errors.email}
              aria-describedby={errors.email ? 'email-error' : undefined}
              type="email"
              placeholder="you@example.com"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
            />
            {errors.email && (
              <p id="email-error" className="text-sm text-destructive">{errors.email}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <div className="relative">
              <Input
                id="password"
                autoComplete="new-password"
                disabled={isLoading}
                aria-invalid={!!errors.password}
                aria-describedby={errors.password ? 'password-help password-error' : 'password-help'}
                className="pr-12"
                type={showPassword ? "text" : "password"}
                placeholder="Min 8 characters"
                value={form.password}
                onChange={(e) => updateField('password', e.target.value)}
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <p id="password-help" className="text-xs text-muted-foreground">Use at least 8 characters. Avoid common passwords or passwords made only of numbers.</p>
            {showPasswordChecks && (
              <div className="space-y-1 pt-1">
                {passwordChecks.map((check) => (
                  <p
                    key={check.label}
                    className={`flex items-center gap-1.5 text-xs ${
                      check.met ? "text-green-600" : "text-muted-foreground"
                    }`}
                  >
                    {check.met ? (
                      <Check className="h-3.5 w-3.5" />
                    ) : (
                      <X className="h-3.5 w-3.5" />
                    )}
                    {check.label}
                  </p>
                ))}
              </div>
            )}
            {errors.password && (
              <p id="password-error" className="text-sm text-destructive">{errors.password}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                autoComplete="new-password"
                disabled={isLoading}
                aria-invalid={!!errors.confirmPassword}
                aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
                type={showConfirmPassword ? "text" : "password"}
                className="pr-12"
                placeholder="Re-enter password"
                value={form.confirmPassword}
                onChange={(e) =>
                  updateField('confirmPassword', e.target.value)
                }
              />
              <button
                type="button"
                aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                aria-pressed={showConfirmPassword}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {confirmPasswordStatus && !errors.confirmPassword && (
              <p
                className={`flex items-center gap-1.5 text-xs ${
                  confirmPasswordStatus === "match"
                    ? "text-green-600"
                    : "text-destructive"
                }`}
              >
                {confirmPasswordStatus === "match" ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <X className="h-3.5 w-3.5" />
                )}
                {confirmPasswordStatus === "match"
                  ? "Passwords match"
                  : "Passwords do not match"}
              </p>
            )}
            {errors.confirmPassword && (
              <p id="confirmPassword-error" className="text-sm text-destructive">
                {errors.confirmPassword}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex items-center space-x-2">
              <input
                type="checkbox"
                id="terms"
                disabled={isLoading}
                aria-invalid={!!errors.terms}
                aria-describedby={errors.terms ? 'terms-error' : undefined}
                checked={form.termsAccepted}
                onChange={(e) =>
                  updateField('termsAccepted', e.target.checked)
                }
                className="rounded border-gray-300"
              />
              <Label htmlFor="terms" className="text-sm">
                I agree to the Terms of Service and Privacy Policy
              </Label>
            </div>
            {errors.terms && (
              <p id="terms-error" className="text-sm text-destructive">{errors.terms}</p>
            )}
          </div>

          <div className="pt-4">
            <Button
              variant="clinical"
              size="xl"
              className="w-full"
              type="submit"
              disabled={isLoading}
            >
              {isLoading ? "Creating Account..." : "Create Account"}
            </Button>
          </div>
        </motion.form>

        <p className="text-center text-sm text-muted-foreground mt-6">
          Already have an account?{" "}
          <button
            onClick={() => navigate("/login")}
            className="text-primary font-semibold hover:underline"
          >
            Sign in
          </button>
        </p>
      </div>
    </div>
  );
};

export default SignUpScreen;
