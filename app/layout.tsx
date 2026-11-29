import type { Metadata, Viewport } from 'next';
import { Bagel_Fat_One, Onest } from 'next/font/google';
import './globals.css';
import AuthProvider from '@/components/auth-provider';
import BottomNav from '@/components/bottom-nav';
import { ThemeProvider } from '@/components/theme-provider';
import { Toaster } from '@/components/ui/sonner';
import ViewportDebug from '@/components/viewport-debug';
import { env } from '@/lib/env';
import { SITE_DESCRIPTION, SITE_NAME, siteOpenGraph } from '@/lib/site-metadata';

const display = Bagel_Fat_One({
  variable: '--font-display',
  subsets: ['latin'],
  weight: '400',
});

const body = Onest({
  variable: '--font-body',
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  // Resolves relative URLs in page metadata (e.g. seed images under /images) to absolute
  // ones, which Open Graph previews require.
  metadataBase: new URL(env.NEXTAUTH_URL),
  title: {
    default: 'NomNoms Recipe Manager',
    template: '%s | NomNoms',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  // The share image comes from app/opengraph-image.tsx; Next adds og:image and
  // twitter:image tags for it automatically.
  openGraph: {
    ...siteOpenGraph,
    type: 'website',
    url: '/',
    title: 'NomNoms Recipe Manager',
    description: SITE_DESCRIPTION,
  },
  twitter: {
    card: 'summary_large_image',
  },
  icons: {
    icon: [
      // Swaps to the lighter dark-mode tile via prefers-color-scheme; PNGs are fallbacks.
      { url: '/icon.svg', type: 'image/svg+xml' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: '/apple-touch-icon.png',
    other: [
      { url: '/android-chrome-192x192.png', sizes: '192x192', type: 'image/png' },
      { url: '/android-chrome-512x512.png', sizes: '512x512', type: 'image/png' },
    ],
  },
  manifest: '/site.webmanifest',
  // iOS home-screen app: without black-translucent, iOS 26 sizes the viewport short by
  // the status bar height while still drawing the page under it, so the fixed bottom
  // nav floats that far above the screen edge. Works together with viewport-fit=cover.
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: 'black-translucent',
  },
};

// viewport-fit=cover lets the page span the whole screen on iOS. Without it, the
// home-screen app pins `bottom: 0` above the home indicator while scrolled content still
// shows below it, and env(safe-area-inset-*) resolves to 0. Elements pinned to an edge
// pad themselves with those insets (see BottomNav and CookMode).
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const theme = localStorage.getItem('theme');
                const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
                if (theme === 'dark' || (!theme && prefersDark)) {
                  document.documentElement.classList.add('dark');
                }
              } catch (e) {}
            `,
          }}
        />
      </head>
      <body
        className={`${display.variable} ${body.variable} antialiased relative min-h-screen bg-background text-foreground font-body pb-28 md:pb-0`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            {children}
            <BottomNav />
            <ViewportDebug />
          </AuthProvider>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
