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
 * viewport shrunk and offset (e.g. height 780 at offsetTop 68 inside an 848px layout
 * viewport). Fixed elements then pin to that shrunken box's bottom, and anything moved
 * below it is clipped, so the nav can't simply be translated back down. Scrolling to the
 * top resets iOS's state, so once the keyboard has closed, jump to the top and straight
 * back. One attempt per keyboard close, so it can't loop if iOS ignores it.
 */
function useResetViewportAfterKeyboard() {
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    let pending = false;
    const timers: number[] = [];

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
    // Pinch-zoom legitimately shrinks the visual viewport; only act at scale 1.
    const stuck = () =>
      Math.abs(vv.scale - 1) < 0.01 &&
      (vv.height < window.innerHeight - 1 || vv.offsetTop > 1);

    const check = () => {
      if (!pending || editing() || !stuck()) return;
      pending = false;
      const x = window.scrollX;
      const y = window.scrollY;
      window.scrollTo(x, 0);
      requestAnimationFrame(() => {
        window.scrollTo(x, y);
        const w = window as Window & { __nnViewportResets?: number };
        w.__nnViewportResets = (w.__nnViewportResets ?? 0) + 1;
      });
    };
    // The keyboard finishes closing after focusout; check as it settles.
    const onFocusOut = () => {
      pending = true;
      timers.forEach(clearTimeout);
      timers.length = 0;
      timers.push(window.setTimeout(check, 350), window.setTimeout(check, 800));
      timers.push(window.setTimeout(() => (pending = false), 1500));
    };

    document.addEventListener('focusout', onFocusOut);
    vv.addEventListener('resize', check);
    return () => {
      timers.forEach(clearTimeout);
      document.removeEventListener('focusout', onFocusOut);
      vv.removeEventListener('resize', check);
    };
  }, []);
}

/**
 * Phone navigation: a tab bar pinned to the bottom of the screen. Hidden from `md` up,
 * where the page header carries the same links. The root layout pads the body so page
 * content never ends underneath it.
 */
export default function BottomNav() {
  useResetViewportAfterKeyboard();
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
