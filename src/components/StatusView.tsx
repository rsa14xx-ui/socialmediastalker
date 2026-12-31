export type StatusKind = 'idle' | 'loading' | 'empty' | 'error';

interface Props {
  kind: StatusKind;
  message?: string;
  onRetry?: () => void;
}

export default function StatusView({ kind, message, onRetry }: Props) {
  if (kind === 'loading') {
    return (
      <div className="card p-6" role="status" aria-live="polite">
        <p className="label mb-4">Fetching public data…</p>
        <div className="pulse-bar" aria-hidden="true" />
        <div className="mt-6 flex items-center gap-4" aria-hidden="true">
          <div className="h-16 w-16 rounded-lg border border-[#262626] bg-black" />
          <div className="flex-1 space-y-2">
            <div className="h-4 w-1/3 rounded bg-[#1a1a1a]" />
            <div className="h-3 w-1/4 rounded bg-[#1a1a1a]" />
          </div>
        </div>
      </div>
    );
  }

  if (kind === 'empty') {
    return (
      <div className="card p-6" role="status" aria-live="polite">
        <p className="label mb-2">No result</p>
        <p className="text-neutral-300">{message || 'No public profile was found for that username.'}</p>
        <p className="mt-2 font-mono text-xs text-neutral-500">
          Check the spelling and make sure the platform selected is correct.
        </p>
      </div>
    );
  }

  if (kind === 'error') {
    return (
      <div className="card border-red-900/60 p-6" role="alert">
        <p className="label mb-2 !text-red-400">Error</p>
        <p className="break-words text-neutral-300">{message || 'Something went wrong.'}</p>
        {onRetry && (
          <button type="button" className="btn-ghost mt-4" onClick={onRetry}>
            Retry
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="card p-6">
      <p className="label mb-2">Ready</p>
      <p className="text-neutral-400">Pick a platform, enter a username and search.</p>
    </div>
  );
}
