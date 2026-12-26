export type SignupErrors = Partial<Record<'name' | 'email' | 'password' | 'confirmPassword' | 'terms' | 'general', string>>;

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};
}

function message(value: unknown): string | undefined {
  if (Array.isArray(value)) return value.map(message).filter(Boolean).join(' ') || undefined;
  if (typeof value === 'object' && value) return message(record(value).message ?? record(value).detail);
  if (typeof value !== 'string' || !value.trim() || /[<>]|traceback|exception|sqlstate/i.test(value)) return undefined;
  return value.trim().slice(0, 500);
}

/** Supports the backend envelope and plain Django REST Framework errors. */
export function getSignupErrors(error: unknown): SignupErrors {
  const err = record(error);
  const response = record(err.response);
  const status = Number(response.status);
  if (!status) {
    return { general: err.code === 'ECONNABORTED' || err.code === 'ETIMEDOUT'
      ? 'This is taking longer than expected. Check your email for a verification message before trying again.'
      : 'We could not confirm your registration. Check your connection and email for a verification message before trying again.' };
  }
  if (status === 429) return { general: 'Too many attempts. Please wait a few minutes before trying again.' };
  if (status >= 500) return { general: 'We could not confirm your registration because the service is temporarily unavailable. Check your email before trying again in a few minutes.' };
  if (status === 401 || status === 403) return { general: 'We could not process your signup request. Please refresh this page and try again.' };

  const body = record(response.data);
  const fields = { ...body, ...record(body.errors) };
  const errors: SignupErrors = {};
  for (const [apiField, formField] of Object.entries({
    full_name: 'name', email: 'email', password: 'password', confirm_password: 'confirmPassword',
  } as const)) {
    const text = message(fields[apiField]);
    if (text) errors[formField] = text;
  }
  if (errors.email && /already|exists|unique/i.test(errors.email)) {
    errors.email = 'An account with this email already exists. Sign in, or reset your password if you have forgotten it.';
  }
  if (errors.confirmPassword && /match/i.test(errors.confirmPassword)) {
    errors.confirmPassword = 'Passwords do not match. Enter the same password in both fields.';
  }
  const general = message(fields.non_field_errors) ?? message(body.detail) ?? message(body.errors);
  if (general) errors.general = general;
  if (!Object.keys(errors).length) {
    const text = message(body.message);
    errors.general = text && !/validation failed/i.test(text)
      ? text : 'We could not create your account. Please check your details and try again.';
  }
  return errors;
}
