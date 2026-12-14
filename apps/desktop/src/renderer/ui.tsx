import type { ComponentProps } from 'react';
import type { PlatformId } from '@selaras/shared';

export const PLATFORM_META: Record<PlatformId, { name: string; color: string; hint: string }> = {
  twitch: { name: 'Twitch', color: '#9146ff', hint: 'Nama atau URL channel' },
  youtube: { name: 'YouTube', color: '#ff3b3b', hint: 'URL atau ID video live' },
  demo: { name: 'Demo', color: '#14b8a6', hint: 'Nama bebas (chat palsu)' },
};

export function Button({ active, className = '', ...props }: ComponentProps<'button'> & { active?: boolean }) {
  return (
    <button
      type="button"
      className={`rounded-md border px-2.5 py-1 disabled:opacity-40 ${active ? 'border-accent bg-accent text-white' : 'border-line bg-raised hover:border-accent'} ${className}`}
      {...props}
    />
  );
}

export function PlatformTag({ platform }: { platform: PlatformId }) {
  const meta = PLATFORM_META[platform];
  return (
    <span className="rounded px-1.5 py-px text-[10px] font-bold text-white uppercase" style={{ background: meta.color }}>
      {meta.name}
    </span>
  );
}
