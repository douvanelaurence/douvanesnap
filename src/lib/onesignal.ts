// Official OneSignal Web SDK v16. All consent changes are user initiated.
type OneSignalSdk = {
  init: (options: Record<string, unknown>) => Promise<void>;
  login: (userId: string) => Promise<void>;
  logout: () => Promise<void>;
  Notifications: { permission: boolean; isPushSupported: () => boolean; addEventListener: (name: string, cb: () => void) => void };
  User: { PushSubscription: { optedIn: boolean; optIn: () => Promise<void>; optOut: () => Promise<void>; addEventListener: (name: string, cb: () => void) => void } };
};
declare global {
  interface Window { OneSignalDeferred?: Array<(sdk: OneSignalSdk) => void>; }
}
export type PushState = { status: 'idle' | 'loading' | 'ready' | 'preview' | 'missing' | 'unsupported' | 'error'; optedIn: boolean; permission: boolean };
let state: PushState = { status: 'idle', optedIn: false, permission: false };
const listeners = new Set<() => void>();
export const subscribePush = (listener: () => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; };
export const getPushState = () => state;
const update = (next: Partial<PushState>) => { state = { ...state, ...next }; listeners.forEach(fn => fn()); };
let sdk: OneSignalSdk | null = null;
let initialization: Promise<void> | null = null;

export function isPushPreview(host: string, framed: boolean) {
  host = host.toLowerCase();
  return framed || host === 'localhost' || host === '127.0.0.1' ||
    /^(?:id-preview|preview)(?:-[a-z0-9]+)?--/.test(host) ||
    /^project--.+-dev\./.test(host) ||
    /(^|\.)(lovableproject(?:-dev)?\.com|beta\.lovable\.dev)$/.test(host);
}
export function pushOptions(appId: string) {
  return {
    appId,
    serviceWorkerPath: '/OneSignalSDKWorker.js',
    // Separate scope preserves the existing offline worker.
    serviceWorkerParam: { scope: '/onesignal/' },
    autoResubscribe: false,
    notifyButton: { enable: false },
    promptOptions: { slidedown: { prompts: [{ type: 'push', autoPrompt: false }] } },
  };
}
const refresh = () => {
  if (sdk) update({ optedIn: !!sdk.User.PushSubscription.optedIn, permission: !!sdk.Notifications.permission });
};
export function initOneSignal(): Promise<void> {
  if (initialization) return initialization;
  if (isPushPreview(window.location.hostname, window.self !== window.top)) {
    update({ status: 'preview' }); return Promise.resolve();
  }
  const appId = import.meta.env.VITE_LOVABLE_CONNECTOR_ONESIGNAL_APP_ID || import.meta.env.VITE_ONESIGNAL_APP_ID;
  if (!appId) { update({ status: 'missing' }); return Promise.resolve(); }
  if (!window.isSecureContext || !('serviceWorker' in navigator)) {
    update({ status: 'unsupported' }); return Promise.resolve();
  }
  update({ status: 'loading' });
  initialization = new Promise<void>((resolve) => {
    const timer = window.setTimeout(() => { update({ status: 'error' }); resolve(); }, 15000);
    const finish = () => { window.clearTimeout(timer); resolve(); };
    (window.OneSignalDeferred ||= []).push(async (oneSignal) => {
      try {
        await oneSignal.init(pushOptions(appId));
        sdk = oneSignal;
        if (!sdk.Notifications.isPushSupported()) { update({ status: 'unsupported' }); finish(); return; }
        sdk.User.PushSubscription.addEventListener('change', refresh);
        sdk.Notifications.addEventListener('permissionChange', refresh);
        update({ status: 'ready' }); refresh();
      } catch { update({ status: 'error' }); }
      finish();
    });
    if (!document.getElementById('onesignal-sdk')) {
      const script = document.createElement('script');
      script.id = 'onesignal-sdk';
      script.src = 'https://cdn.onesignal.com/sdks/web/v16/OneSignalSDK.page.js';
      script.defer = true;
      script.onerror = () => { update({ status: 'error' }); finish(); };
      document.head.appendChild(script);
    }
  });
  return initialization;
}
let identityQueue = Promise.resolve();
export function syncOneSignalUser(userId: string | null) {
  identityQueue = identityQueue.then(async () => {
    await initOneSignal();
    if (!sdk || state.status !== 'ready') return;
    try { if (userId) await sdk.login(userId); else await sdk.logout(); refresh(); }
    catch { update({ status: 'error' }); }
  });
  return identityQueue;
}
export async function setPushSubscription(enabled: boolean) {
  await initOneSignal();
  if (!sdk || state.status !== 'ready') throw new Error('Push is unavailable');
  // optIn is invoked only by the settings button, never initialization.
  if (enabled) await sdk.User.PushSubscription.optIn();
  else await sdk.User.PushSubscription.optOut();
  refresh();
}
