'use client';

import { useEffect, useRef, useState } from 'react';
import { Bookmark, Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { bookmarkletHref } from '@/lib/bookmarklet';

/**
 * Ways to send a page from the normal browser to Discover. The bookmarklet (lib/bookmarklet.ts)
 * sends the page itself, so it works on sites that block our server. Its href is set after
 * mount: React refuses to render `javascript:` URLs, and the origin is only known in the
 * browser (so preview deployments get their own bookmarklet).
 */
export default function ClipperHelp() {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const [href, setHref] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const value = bookmarkletHref(window.location.origin);
    setHref(value);
    linkRef.current?.setAttribute('href', value);
  }, []);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(href);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked; nothing else to offer here.
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">Save from any site</CardTitle>
        <CardDescription>
          Found a recipe while browsing? The Save to NomNoms bookmarklet sends the page here to
          preview and save. It also works on sites that block imports from our server
          (Allrecipes, Serious Eats, Food Network and others).
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div>
          <p className="font-medium">Desktop</p>
          <p className="text-muted-foreground mb-2">
            Drag this button to your bookmarks bar, then click it on any recipe page. Allow
            pop-ups if your browser asks: it opens NomNoms in a new tab.
          </p>
          <a
            ref={linkRef}
            // Placeholder until the effect sets the real code; clicking it here does nothing.
            href="#"
            onClick={e => e.preventDefault()}
            draggable
            className="inline-flex items-center gap-2 rounded-md border bg-secondary px-3 py-1.5 font-medium cursor-grab"
            title="Drag to your bookmarks bar"
          >
            <Bookmark className="h-4 w-4" />
            Save to NomNoms
          </a>
        </div>
        <div>
          <p className="font-medium">iPhone and iPad (Safari)</p>
          <p className="text-muted-foreground mb-2">
            Copy the bookmarklet code, bookmark any page (Share → Add Bookmark), then edit that
            bookmark and paste the code as its address. Or copy a recipe&apos;s link and paste it
            into the box above.
          </p>
          <Button variant="outline" size="sm" onClick={copy} disabled={!href}>
            {copied ? <Check className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
            {copied ? 'Copied' : 'Copy bookmarklet code'}
          </Button>
        </div>
        <div>
          <p className="font-medium">Android</p>
          <p className="text-muted-foreground">
            Install NomNoms (browser menu → Add to Home screen), then use Share → NomNoms on a
            recipe page. Sites that block our server can&apos;t be imported this way; add those
            manually.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
