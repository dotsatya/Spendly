import { z } from 'zod';

export const signUpSchema = z.object({
  firstName: z.string().trim().min(1, 'First name is required'),
  lastName: z.string().trim().min(1, 'Last name is required'),
  email: z.string().trim().email('Enter a valid email.').min(1, 'Email is required.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export type SignUpFormValues = z.infer<typeof signUpSchema>;

export const signInSchema = z.object({
  email: z.string().trim().email('Enter a valid email.').min(1, 'Email is required.'),
  password: z.string().min(8, 'Password must be at least 8 characters.'),
});

export type SignInFormValues = z.infer<typeof signInSchema>;

export const codeSchema = z.object({
  code: z.string().trim().min(1, 'Enter the verification code.'),
});

export type CodeFormValues = z.infer<typeof codeSchema>;

type ClerkErrorLike = {
  code?: string;
  message?: string;
  longMessage?: string;
  errors?: { code?: string; message?: string; longMessage?: string }[];
};

/** Formats Clerk auth errors into clear, actionable guidance for users. */
export function formatClerkAuthError(err: unknown, fallback: string): string {
  const e = err as ClerkErrorLike | null | undefined;
  const first = e?.errors?.[0];
  const code = first?.code ?? e?.code ?? '';
  const raw = first?.longMessage ?? first?.message ?? e?.longMessage ?? e?.message ?? '';

  if (code === 'form_password_pwned' || /data breach|pwned/i.test(raw)) {
    return 'This password appeared in a known data breach. Choose a unique password with at least 8 characters (mix letters, numbers, and symbols).';
  }
  if (
    code === 'form_password_length_too_short' ||
    code === 'form_password_not_strong_enough' ||
    /8 characters|stronger password/i.test(raw)
  ) {
    return 'Password must be at least 8 characters. For generated or custom passwords, use a mix of uppercase, lowercase, numbers, and symbols.';
  }
  if (code === 'form_password_size_in_bytes_exceeded') {
    return 'Password is too long (maximum 72 bytes). Please use a shorter password.';
  }
  if (code === 'strategy_for_user_invalid' || /another method|google/i.test(raw)) {
    return 'This email is linked to Google Sign-In. Tap "Continue with Google" above to log in.';
  }
  if (code === 'form_password_incorrect') {
    return 'Incorrect password. Check your password, tap "Forgot password?", or use "Continue with Google".';
  }

  return raw || (err instanceof Error ? err.message : fallback);
}
