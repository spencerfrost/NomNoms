'use client';

import { useEffect, useState } from 'react';

const STORAGE_KEY = 'nn-viewport-debug';
const TOGGLE_EVENT = 'nn-viewport-debug-toggle';

/** Flip the viewport readout on or off (persisted, so it survives reopening the app). */
export function toggleViewportDebug() {
  try {
    const on = localStorage.getItem(STORAGE_KEY) === '1';
    if (on) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, '1');
  } catch {}
  window.dispatchEvent(new Event(TOGGLE_EVENT));
}

type Reading = Record<string, string | number>;

function read(): Reading {
  const vv = window.visualViewport;
  const nav = document.querySelector<HTMLElement>('nav[aria-label="Main"]');
  const rect = nav?.getBoundingClientRect();
  const probe = document.createElement('div');
  probe.style.cssText =
    'position:fixed;visibility:hidden;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)';
  document.body.appendChild(probe);
  const cs = getComputedStyle(probe);
  const insets = `${cs.paddingTop} / ${cs.paddingBottom}`;
  probe.remove();
  const active = document.activeElement;

  return {
    innerH: window.innerHeight,
    clientH: document.documentElement.clientHeight,
    screenH: window.screen.height,
    vvH: vv ? Math.round(vv.height * 10) / 10 : 'n/a',
    vvTop: vv ? Math.round(vv.offsetTop * 10) / 10 : 'n/a',
    vvPageTop: vv ? Math.round(vv.pageTop) : 'n/a',
    scrollY: Math.round(window.scrollY),
    navTop: rect ? Math.round(rect.top) : 'n/a',
    navBottom: rect ? Math.round(rect.bottom) : 'n/a',
    resets: (window as Window & { __nnViewportResets?: number }).__nnViewportResets ?? 0,
    safeTopBottom: insets,
    standalone: String(
      window.matchMedia('(display-mode: standalone)').matches ||
        (navigator as Navigator & { standalone?: boolean }).standalone === true
    ),
    focused: active && active !== document.body ? active.tagName.toLowerCase() : '-',
  };
}

/**
 * Temporary on-device readout of viewport measurements, for chasing the iOS bug where the
 * bottom nav floats after the keyboard closes. Off by default; tapping the Recipes tab
 * five times quickly toggles it.
 */
export default function ViewportDebug() {
  const [on, setOn] = useState(false);
  const [reading, setReading] = useState<Reading | null>(null);

  useEffect(() => {
    const sync = () => {
      try {
        setOn(localStorage.getItem(STORAGE_KEY) === '1');
      } catch {}
    };
    sync();
    window.addEventListener(TOGGLE_EVENT, sync);
    return () => window.removeEventListener(TOGGLE_EVENT, sync);
  }, []);

  useEffect(() => {
    if (!on) return;
    let frame = 0;
    const schedule = () => {
      if (!frame)
        frame = requestAnimationFrame(() => {
          frame = 0;
          setReading(read());
        });
    };
    const vv = window.visualViewport;
    vv?.addEventListener('resize', schedule);
    vv?.addEventListener('scroll', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('focusin', schedule);
    document.addEventListener('focusout', schedule);
    // Catch changes that fire no event (e.g. the keyboard animation settling).
    const interval = window.setInterval(schedule, 500);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      window.clearInterval(interval);
      vv?.removeEventListener('resize', schedule);
      vv?.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('focusin', schedule);
      document.removeEventListener('focusout', schedule);
    };
  }, [on]);

  if (!on || !reading) return null;

  return (
    <div
      className="pointer-events-none fixed top-[max(3.5rem,calc(env(safe-area-inset-top)+0.5rem))] right-2 z-[100] rounded-lg bg-black/80 px-2 py-1.5 font-mono text-[11px] leading-tight text-lime-300"
      aria-hidden="true"
    >
      {Object.entries(reading).map(([key, value]) => (
        <div key={key}>
          {key}: {value}
        </div>
      ))}
    </div>
  );
}
