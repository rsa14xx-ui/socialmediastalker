'use client';

import { PLATFORMS, type PlatformId } from '../config/platforms';

interface Props {
  value: PlatformId;
  onChange: (id: PlatformId) => void;
}

export default function PlatformSelector({ value, onChange }: Props) {
  return (
    <div>
      <p className="label mb-3" id="platform-label">
        Platform
      </p>
      <div
        role="radiogroup"
        aria-labelledby="platform-label"
        className="grid grid-cols-2 gap-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-3"
      >
        {PLATFORMS.map((p) => (
          <button
            key={p.id}
            type="button"
            role="radio"
            aria-checked={value === p.id}
            className="platform-btn"
            onClick={() => onChange(p.id)}
          >
            {p.label}
          </button>
        ))}
      </div>
    </div>
  );
}
