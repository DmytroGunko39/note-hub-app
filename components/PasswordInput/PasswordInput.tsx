'use client';

import { useId, useState } from 'react';
import type { InputHTMLAttributes } from 'react';
import css from './PasswordInput.module.css';

type PasswordInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'>;

export default function PasswordInput({
  className,
  ...props
}: PasswordInputProps) {
  const [isVisible, setIsVisible] = useState(false);
  const generatedId = useId();
  const inputId = props.id ?? generatedId;
  const label = isVisible ? 'Hide password' : 'Show password';

  return (
    <div className={css.wrapper}>
      <input
        {...props}
        id={inputId}
        type={isVisible ? 'text' : 'password'}
        className={className}
      />
      <button
        type="button"
        className={css.toggle}
        onClick={() => setIsVisible((visible) => !visible)}
        aria-label={label}
        aria-pressed={isVisible}
        aria-controls={inputId}
        title={label}
        tabIndex={-1}
      >
        {isVisible ? (
          <svg
            className={css.icon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9.9 5.6A9.9 9.9 0 0 1 12 5.4c6.6 0 10.2 6.6 10.2 6.6a18.7 18.7 0 0 1-3 4.1" />
            <path d="M6.6 6.8A18.4 18.4 0 0 0 1.8 12s3.6 6.6 10.2 6.6a9.8 9.8 0 0 0 4.2-.9" />
            <path d="M10.1 10.1a2.7 2.7 0 0 0 3.8 3.8" />
            <line x1="3" y1="3" x2="21" y2="21" />
          </svg>
        ) : (
          <svg
            className={css.icon}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M1.8 12S5.4 5.4 12 5.4 22.2 12 22.2 12 18.6 18.6 12 18.6 1.8 12 1.8 12Z" />
            <circle cx="12" cy="12" r="3.2" />
          </svg>
        )}
      </button>
    </div>
  );
}
