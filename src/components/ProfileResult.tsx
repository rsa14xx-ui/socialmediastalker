'use client';

import { useState } from 'react';
import type { NormalizedProfile } from '../services/api';

interface Props {
  profile: NormalizedProfile;
  raw: unknown;
  platformLabel: string;
}

function Avatar({ src, label }: { src?: string; label: string }) {
  const [failed, setFailed] = useState(false);
  const letter = (label.replace(/^@+/, '').charAt(0) || '?').toUpperCase();

  if (!src || failed) {
    return (
      <div
        className="flex h-20 w-20 shrink-0 items-center justify-center rounded-lg border border-[#262626] bg-black font-mono text-3xl font-semibold"
        aria-hidden="true"
      >
        {letter}
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={`Avatar of ${label}`}
      width={80}
      height={80}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className="h-20 w-20 shrink-0 rounded-lg border border-[#262626] bg-black object-cover"
    />
  );
}

export default function ProfileResult({ profile, raw, platformLabel }: Props) {
  const [showRaw, setShowRaw] = useState(false);
  const title = profile.name ?? profile.username ?? profile.id ?? 'Unknown';

  let rawText = '';
  try {
    rawText = JSON.stringify(raw, null, 2) ?? '';
  } catch {
    rawText = 'Unable to display raw response.';
  }

  return (
    <article className="card corners p-5 sm:p-6" aria-label={`${platformLabel} profile result`}>
      <p className="label mb-4">{platformLabel} · Result</p>

      <div className="flex items-start gap-4">
        <Avatar src={profile.avatar} label={title} />
        <div className="min-w-0 flex-1">
          <h2 className="break-words text-2xl font-semibold leading-tight">{title}</h2>
          {profile.username && (
            <p className="mt-1 break-all font-mono text-sm text-neutral-400">@{profile.username.replace(/^@+/, '')}</p>
          )}
          {profile.id && (
            <p className="mt-1 break-all font-mono text-xs text-neutral-500">ID {profile.id}</p>
          )}
        </div>
      </div>

      {profile.bio && (
        <p className="mt-5 whitespace-pre-wrap break-words text-neutral-300">{profile.bio}</p>
      )}

      {profile.stats.length > 0 && (
        <dl className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3">
          {profile.stats.map((s) => (
            <div key={s.label} className="rounded-lg border border-[#262626] bg-black p-3">
              <dt className="label">{s.label}</dt>
              <dd className="mt-1 break-all font-mono text-lg">{s.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {profile.url && (
          <a href={profile.url} target="_blank" rel="noopener noreferrer" className="btn">
            Open profile ↗
          </a>
        )}
        <button
          type="button"
          className="btn-ghost font-mono text-xs uppercase tracking-[0.12em]"
          onClick={() => setShowRaw((v) => !v)}
          aria-expanded={showRaw}
        >
          {showRaw ? 'Hide raw JSON' : 'View raw JSON'}
        </button>
      </div>

      {profile.extras.length > 0 && (
        <details className="mt-5 rounded-lg border border-[#262626] bg-black">
          <summary className="label cursor-pointer select-none p-3">
            Additional public fields ({profile.extras.length})
          </summary>
          <dl className="grid grid-cols-1 gap-px border-t border-[#262626] bg-[#262626] sm:grid-cols-2">
            {profile.extras.map(([k, v]) => (
              <div key={k} className="bg-black p-3">
                <dt className="label">{k}</dt>
                <dd className="mt-1 break-words font-mono text-xs text-neutral-300">{v}</dd>
              </div>
            ))}
          </dl>
        </details>
      )}

      {showRaw && (
        <pre className="mt-4 max-h-96 overflow-auto rounded-lg border border-[#262626] bg-black p-3 font-mono text-xs text-neutral-300">
          {rawText}
        </pre>
      )}
    </article>
  );
}
