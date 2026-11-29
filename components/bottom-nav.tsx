'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { LayoutGrid, Plus, User } from 'lucide-react';
import { cn } from '@/lib/utils';
import { toggleViewportDebug } from '@/components/viewport-debug';

/**
 * iOS 26 bug workaround: after the on-screen keyboard closes, iOS can leave the visual
 * viewport offset from the layout viewport (`visualViewport.offsetTop` stays non-zero),
 * so `position: fixed; bottom: 0` ends up that far above the screen edge until a reload.
 * Measure where the screen's bottom actually is and translate the nav onto it. While a
 * text field has focus the keyboard is up, so leave the nav where iOS puts it (behind the
 * keyboard) rather than riding on top of it.
 */
function usePinToVisualViewport(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const vv = window.visualViewport;
    const el = ref.current;
    if (!vv || !el) return;

    let offset = 0;
    let frame = 0;

    const editing = () => {
      const active = document.activeElement as HTMLElement | null;
      return (
        !!active &&
        (active.tagName === 'INPUT' ||
          active.tagName === 'TEXTAREA' ||
          active.tagName === 'SELECT' ||
          active.isContentEditable)
      );
    };

    const update = () => {
      frame = 0;
      // Where the nav's bottom would be without our correction, in layout-viewport px.
      const naturalBottom = el.getBoundingClientRect().bottom - offset;
      const screenBottom = vv.offsetTop + vv.height;
      // Hidden from md up (display: none), where there's nothing to correct. Not
      // offsetParent: that's always null for position: fixed elements.
      const hidden = getComputedStyle(el).display === 'none';
      const next = hidden || editing() ? 0 : Math.round(screenBottom - naturalBottom);
      const clamped = Math.abs(next) < 1 ? 0 : next;
      if (clamped !== offset) {
        offset = clamped;
        el.style.transform = offset ? `translate3d(0, ${offset}px, 0)` : '';
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    // The keyboard closing can land after focusout, so check again once it has settled.
    const afterBlur = () => {
      schedule();
      window.setTimeout(schedule, 300);
    };

    vv.addEventListener('resize', schedule);
    vv.addEventListener('scroll', schedule);
    window.addEventListener('scroll', schedule, { passive: true });
    document.addEventListener('focusin', schedule);
    document.addEventListener('focusout', afterBlur);
    schedule();

    return () => {
      cancelAnimationFrame(frame);
      vv.removeEventListener('resize', schedule);
      vv.removeEventListener('scroll', schedule);
      window.removeEventListener('scroll', schedule);
      document.removeEventListener('focusin', schedule);
      document.removeEventListener('focusout', afterBlur);
      el.style.transform = '';
    };
  }, [ref]);
}

/**
 * Phone navigation: a tab bar pinned to the bottom of the screen. Hidden from `md` up,
 * where the page header carries the same links. The root layout pads the body so page
 * content never ends underneath it.
 */
export default function BottomNav() {
  const navRef = useRef<HTMLElement>(null);
  usePinToVisualViewport(navRef);
  // Five quick taps on Recipes toggle the viewport readout (temporary, for the iOS
  // keyboard bug; the home-screen app has no address bar to pass a debug flag).
  const taps = useRef<number[]>([]);
  const countTap = () => {
    const now = Date.now();
    taps.current = [...taps.current.filter(t => now - t < 2000), now];
    if (taps.current.length >= 5) {
      taps.current = [];
      toggleViewportDebug();
    }
  };
  const pathname = usePathname() ?? '/';
  const { data: session } = useSession();

  const onRecipes = pathname === '/' || pathname.startsWith('/recipes');
  const onAccount = pathname.startsWith('/profile') || pathname.startsWith('/auth');
  const account = session
    ? { href: '/profile', label: 'You' }
    : { href: '/auth/signin', label: 'Sign in' };

  const tab = (active: boolean) =>
    cn(
      'flex h-14 w-24 flex-col items-center justify-center gap-0.5 rounded-2xl text-xs font-bold',
      active ? 'text-foreground' : 'text-muted-foreground'
    );

  return (
    <nav
      ref={navRef}
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 flex transform-gpu items-center justify-between rounded-t-[28px] bg-card px-7 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))] md:hidden"
    >
      <Link
        href="/"
        onClick={countTap}
        aria-current={onRecipes ? 'page' : undefined}
        className={tab(onRecipes)}
      >
        <LayoutGrid className="size-6" aria-hidden="true" />
        Recipes
      </Link>
      <Link
        href="/add"
        aria-label="Add a recipe"
        aria-current={pathname.startsWith('/add') ? 'page' : undefined}
        className="-mt-9 flex size-16 items-center justify-center rounded-full border-[5px] border-background bg-primary text-primary-foreground"
      >
        <Plus className="size-7" strokeWidth={3} aria-hidden="true" />
      </Link>
      <Link
        href={account.href}
        aria-current={onAccount ? 'page' : undefined}
        className={tab(onAccount)}
      >
        <User className="size-6" aria-hidden="true" />
        {account.label}
      </Link>
    </nav>
  );
}
