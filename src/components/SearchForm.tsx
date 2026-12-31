'use client';

import { useState, type FormEvent } from 'react';
import type { Platform } from '../config/platforms';

interface Props {
  platform: Platform;
  loading: boolean;
  onSubmit: (username: string) => void;
}

export default function SearchForm({ platform, loading, onSubmit }: Props) {
  const [value, setValue] = useState('');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (loading) return;
    const cleaned = value.trim().replace(/^@+/, '').trim();
    if (!cleaned) {
      setError('Enter a username to search.');
      return;
    }
    setError(null);
    setValue(cleaned);
    onSubmit(cleaned);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-6">
      <label htmlFor="username-input" className="label mb-2 block">
        {platform.label} username
      </label>
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          id="username-input"
          name="username"
          type="text"
          inputMode="text"
          autoComplete="off"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          className="input"
          placeholder={platform.placeholder}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            if (error) setError(null);
          }}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? 'username-error' : 'username-hint'}
        />
        <button type="submit" className="btn sm:min-w-[140px]" disabled={loading}>
          {loading ? 'Searching…' : 'Search'}
        </button>
      </div>
      {error ? (
        <p id="username-error" role="alert" className="mt-2 font-mono text-xs text-red-400">
          {error}
        </p>
      ) : (
        <p id="username-hint" className="mt-2 font-mono text-xs text-neutral-500">
          {platform.hint}
        </p>
      )}
    </form>
  );
}
