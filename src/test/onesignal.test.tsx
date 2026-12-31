import "@/lib/i18n";
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { pushOptions, isPushPreview } from '@/lib/onesignal';
import NotificationSettings from '@/components/NotificationSettings';

const { change, current } = vi.hoisted(() => ({ change: vi.fn(), current: { status: 'ready', optedIn: false, permission: false } }));
vi.mock('@/lib/onesignal', async (original) => ({
  ...await original<object>(),
  getPushState: () => current,
  subscribePush: () => () => {},
  setPushSubscription: change,
}));
vi.mock('@/contexts/LanguageContext', () => ({ useLanguage: () => ({ language: 'en' }) }));
vi.mock('@/hooks/useNotifications', () => ({ useNotifications: () => ({ settings: { enabled: false }, permission: 'default', updateSettings: vi.fn(), requestPermission: vi.fn() }) }));
afterEach(() => { cleanup(); change.mockReset(); current.optedIn = false; });

describe('OneSignal consent', () => {
  it('disables automatic prompts and preserves the offline worker scope', () => {
    const options = pushOptions('configured-app');
    expect(options.promptOptions.slidedown.prompts[0].autoPrompt).toBe(false);
    expect(options.autoResubscribe).toBe(false);
    expect(options.serviceWorkerPath).toBe('/OneSignalSDKWorker.js');
    expect(options.serviceWorkerParam.scope).not.toBe('/');
  });
  it('skips Lovable previews and frames while allowing the published app', () => {
    expect(isPushPreview('id-preview--example.lovable.app', false)).toBe(true);
    expect(isPushPreview('preview-abc--example.lovable.app', false)).toBe(true);
    expect(isPushPreview('douvanesnap.lovable.app', true)).toBe(true);
    expect(isPushPreview('douvanesnap.lovable.app', false)).toBe(false);
  });
  it('does not subscribe on render, only when the user opts in', async () => {
    change.mockResolvedValue(undefined);
    render(<NotificationSettings />);
    expect(change).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Turn on push notifications' }));
    await waitFor(() => expect(change).toHaveBeenCalledWith(true));
  });
  it('opts out when the subscribed user clicks the button', async () => {
    current.optedIn = true;
    change.mockResolvedValue(undefined);
    render(<NotificationSettings />);
    fireEvent.click(screen.getByRole('button', { name: 'Turn off push notifications' }));
    await waitFor(() => expect(change).toHaveBeenCalledWith(false));
  });
});
