import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { toast } from 'sonner';
import { ShareButton } from '@/components/recipe/display/ShareButton';

jest.mock('sonner', () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const URL = `${window.location.origin}/recipes/pad-thai`;

function setNavigator(props: Partial<Navigator>) {
  for (const [key, value] of Object.entries(props)) {
    Object.defineProperty(navigator, key, { value, configurable: true, writable: true });
  }
}

describe('ShareButton', () => {
  const writeText = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    writeText.mockResolvedValue(undefined);
    setNavigator({ clipboard: { writeText } as unknown as Clipboard, share: undefined, canShare: undefined });
  });

  it('uses the share sheet when the browser has one', async () => {
    const share = jest.fn().mockResolvedValue(undefined);
    setNavigator({ share });
    render(<ShareButton slug="pad-thai" title="Pad Thai" />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));

    await waitFor(() => expect(share).toHaveBeenCalledWith({ title: 'Pad Thai', url: URL }));
    expect(writeText).not.toHaveBeenCalled();
  });

  it('does nothing when the user closes the share sheet', async () => {
    const share = jest.fn().mockRejectedValue(new DOMException('cancelled', 'AbortError'));
    setNavigator({ share });
    render(<ShareButton slug="pad-thai" title="Pad Thai" />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));

    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(writeText).not.toHaveBeenCalled();
    expect(toast.success).not.toHaveBeenCalled();
  });

  it('copies the link when there is no share sheet', async () => {
    render(<ShareButton slug="pad-thai" title="Pad Thai" />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(URL));
    expect(toast.success).toHaveBeenCalledWith('Link copied', { description: undefined });
  });

  it('falls back to copying when sharing fails', async () => {
    setNavigator({ share: jest.fn().mockRejectedValue(new DOMException('no', 'NotAllowedError')) });
    render(<ShareButton slug="pad-thai" title="Pad Thai" />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(URL));
  });

  it('warns that a private recipe link only works for the author', async () => {
    render(<ShareButton slug="pad-thai" title="Pad Thai" isPrivate />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));

    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith('Link copied', {
        description: expect.stringMatching(/only you/i),
      })
    );
  });

  it('shows the link when copying fails', async () => {
    writeText.mockRejectedValue(new Error('denied'));
    render(<ShareButton slug="pad-thai" title="Pad Thai" />);

    fireEvent.click(screen.getByRole('button', { name: /share/i }));

    await waitFor(() =>
      expect(toast.error).toHaveBeenCalledWith('Could not copy the link', { description: URL })
    );
  });
});
