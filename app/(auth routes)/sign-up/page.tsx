'use client';

import Link from 'next/link';
import { registerUser } from '@/lib/api/clientApi';
import css from './SignUpPage.module.css';
import PasswordInput from '@/components/PasswordInput/PasswordInput';
import { useRouter } from 'next/navigation';
import axios from 'axios';
import { useState } from 'react';
import { RegisterRequestData } from '@/types/types';

export default function SignUpPage() {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSignUp = async (formData: FormData) => {
    const data = Object.fromEntries(formData) as RegisterRequestData;

    try {
      setErrorMessage(null);
      await registerUser(data);
      router.push('/sign-in');
    } catch (error: unknown) {
      if (axios.isAxiosError(error) && error.response?.status === 409) {
        setErrorMessage('A user with this email already exists');
      } else {
        setErrorMessage('Unknown error');
      }
    }
  };

  return (
    <div className={css.mainContent}>
      <div className={css.card}>
        <h1 className={css.formTitle}>Sign up</h1>

        <form className={css.form} action={handleSignUp}>
          <div className={css.formGroup}>
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              name="email"
              className={css.input}
              required
            />
          </div>

          <div className={css.formGroup}>
            <label htmlFor="password">Password</label>
            <PasswordInput
              id="password"
              name="password"
              className={css.input}
              autoComplete="new-password"
              required
            />
          </div>

          <div className={css.actions}>
            <button type="submit" className={css.submitButton}>
              Register
            </button>
          </div>

          {errorMessage && <p className={css.error}>{errorMessage}</p>}
        </form>

        <p className={css.switchAuth}>
          Already have an account?{' '}
          <Link href="/sign-in" className={css.switchLink}>
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
