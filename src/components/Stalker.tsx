'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';
import PlatformSelector from './PlatformSelector';
import SearchForm from './SearchForm';
import ProfileResult from './ProfileResult';
import StatusView from './StatusView';
import { DEFAULT_PLATFORM, getPlatform, type PlatformId } from '../config/platforms';
import { ApiError, fetchProfile, parseResponse, type NormalizedProfile } from '../services/api';

type ViewState =
  | { kind: 'idle' }
  | { kind: 'loading' }
  | { kind: 'success'; profile: NormalizedProfile; raw: unknown; platform: PlatformId }
  | { kind: 'empty'; message?: string }
  | { kind: 'error'; message: string };

export default function Stalker() {
  const [platformId, setPlatformId] = useState<PlatformId>(DEFAULT_PLATFORM);
  const [view, setView] = useState<ViewState>({ kind: 'idle' });
  const abortRef = useRef<AbortController | null>(null);
  const lastQuery = useRef<{ platform: PlatformId; username: string } | null>(null);

  const platform = getPlatform(platformId);

  useEffect(() => () => abortRef.current?.abort(), []);

  const runSearch = useCallback(async (pid: PlatformId, username: string) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    lastQuery.current = { platform: pid, username };
    setView({ kind: 'loading' });

    try {
      const raw = await fetchProfile(pid, username, controller.signal);
      if (controller.signal.aborted) return;
      const { profile, message } = parseResponse(raw);
      if (!profile) {
        setView({ kind: 'empty', message });
        return;
      }
      setView({ kind: 'success', profile, raw, platform: pid });
    } catch (err) {
      if (controller.signal.aborted) return;
      if (err instanceof ApiError) {
        if (err.kind === 'aborted') return;
        if (err.kind === 'notfound') {
          setView({ kind: 'empty' });
          return;
        }
        setView({ kind: 'error', message: err.message });
        return;
      }
      setView({ kind: 'error', message: 'Unexpected error. Please try again.' });
    }
  }, []);

  const handleSubmit = (username: string) => {
    void runSearch(platformId, username);
  };

  const handleRetry = () => {
    const q = lastQuery.current;
    if (q) void runSearch(q.platform, q.username);
  };

  const handlePlatformChange = (id: PlatformId) => {
    if (id === platformId) return;
    abortRef.current?.abort();
    setPlatformId(id);
    setView({ kind: 'idle' });
  };

  const loading = view.kind === 'loading';

  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pb-16 pt-24">
        <section className="mb-10">
          <p className="label mb-4">Public profile lookup</p>
          <h1 className="text-[clamp(2.5rem,8vw,5.5rem)] font-semibold leading-none">
            Look up any public account.
          </h1>
          <p className="mt-5 max-w-xl text-neutral-400">
            Pick a platform, enter a username and read the publicly available profile data. Nothing
            private is accessed.
          </p>
        </section>

        <section className="card corners p-5 sm:p-6" aria-label="Search">
          <PlatformSelector value={platformId} onChange={handlePlatformChange} />
          <SearchForm key={platformId} platform={platform} loading={loading} onSubmit={handleSubmit} />
        </section>

        <section className="mt-6" aria-live="polite">
          {view.kind === 'success' ? (
            <ProfileResult
              profile={view.profile}
              raw={view.raw}
              platformLabel={getPlatform(view.platform).label}
            />
          ) : (
            <StatusView
              kind={view.kind}
              message={view.kind === 'error' || view.kind === 'empty' ? view.message : undefined}
              onRetry={view.kind === 'error' ? handleRetry : undefined}
            />
          )}
        </section>
      </main>
      <Footer />
    </div>
  );
}
