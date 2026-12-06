'use client';

import { Share2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';

interface ShareButtonProps {
  slug: string;
  title: string;
  /** Private recipes only open for their author, so the copied link warns about that. */
  isPrivate?: boolean;
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Shares the recipe's link with the device's share sheet where there is one (mostly
 * phones), and otherwise copies it to the clipboard.
 */
export function ShareButton({ slug, title, isPrivate = false }: ShareButtonProps) {
  const handleShare = async () => {
    const url = `${window.location.origin}/recipes/${encodeURIComponent(slug)}`;
    const shareData = { title, url };

    if (typeof navigator.share === 'function' && (navigator.canShare?.(shareData) ?? true)) {
      try {
        await navigator.share(shareData);
        return;
      } catch (error) {
        // The user closed the share sheet: nothing to do.
        if (error instanceof DOMException && error.name === 'AbortError') return;
        // Any other failure (e.g. not allowed in this context): fall back to copying.
      }
    }

    if (await copyToClipboard(url)) {
      toast.success('Link copied', {
        description: isPrivate
          ? 'This recipe is private: only you can open the link.'
          : undefined,
      });
    } else {
      toast.error('Could not copy the link', { description: url });
    }
  };

  return (
    <Button
      variant="ghost"
      size="icon"
      // Matches the height of the large "Start cooking" button it sits beside.
      className="size-14 bg-card hover:bg-card/70"
      onClick={handleShare}
      aria-label="Share recipe"
      title="Share recipe"
    >
      <Share2 className="size-6" />
    </Button>
  );
}
