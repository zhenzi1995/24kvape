import { CHATWOOT_BASE_URL, CHATWOOT_WEBSITE_TOKEN } from '@/lib/config';

type ChatwootApi = {
  toggle: (state?: 'open' | 'close') => void;
};

declare global {
  interface Window {
    chatwootSettings?: Record<string, string | boolean>;
    chatwootSDK?: { run: (config: { websiteToken: string; baseUrl: string }) => void };
    $chatwoot?: ChatwootApi;
  }
}

let loadPromise: Promise<void> | null = null;
let instantPanelEl: HTMLDivElement | null = null;
let pendingContactHref = '/contact';
let openSeq = 0;

function ensureInstantStyles(): void {
  if (typeof document === 'undefined') return;
  if (document.getElementById('chatwoot-instant-critical')) return;
  const style = document.createElement('style');
  style.id = 'chatwoot-instant-critical';
  style.textContent = `
    .chatwoot-instant-panel{position:fixed;right:16px;bottom:16px;z-index:2147483000;width:min(380px,calc(100vw - 24px));height:min(560px,calc(100vh - 32px));opacity:1;transition:opacity .18s ease}
    .chatwoot-instant-panel[hidden]{display:none!important}
    .chatwoot-instant-panel.is-fading{opacity:0;pointer-events:none}
    .chatwoot-instant-panel__card{display:flex;flex-direction:column;width:100%;height:100%;border-radius:16px;overflow:hidden;background:#fff;box-shadow:0 12px 40px rgba(0,0,0,.18);border:1px solid rgba(244,240,234,.14)}
    .chatwoot-instant-panel__header{display:flex;align-items:center;justify-content:space-between;padding:14px 16px;background:#fb4a14;color:#fff}
    .chatwoot-instant-panel__title{font-size:15px;font-weight:600}
    .chatwoot-instant-panel__close{border:none;background:transparent;color:#fff;font-size:24px;line-height:1;cursor:pointer;padding:0 4px}
    .chatwoot-instant-panel__body{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:20px;background:#fafafa;text-align:center;color:#555;font-size:14px;line-height:1.5}
    .chatwoot-instant-panel__spinner{width:32px;height:32px;border:3px solid rgba(244,240,234,.14);border-top-color:#fb4a14;border-radius:50%;animation:cwSpin .7s linear infinite}
    .chatwoot-instant-panel__link{color:#fb4a14;font-weight:600;text-decoration:none;border:none;background:transparent;cursor:pointer;font:inherit;padding:0}
    .chatwoot-instant-panel__link:hover{text-decoration:underline}
    @keyframes cwSpin{to{transform:rotate(360deg)}}
    @media (max-width:768px){
      .chatwoot-instant-panel{inset:0;left:0;right:0;bottom:0;top:0;width:100vw;height:100vh;max-height:100dvh;margin:0}
      .chatwoot-instant-panel__card{border-radius:0;width:100%;height:100%}
      .chatwoot-instant-panel__header{padding:14px 16px 14px 20px}
      .chatwoot-instant-panel__title{font-size:16px}
      body.chatwoot-open .woot-widget-holder{z-index:2147482900!important}
    }
  `;
  document.head.appendChild(style);
}

function setPanelBody(html: string): void {
  const body = instantPanelEl?.querySelector('.chatwoot-instant-panel__body');
  if (!body) return;
  body.innerHTML = html;
  body.querySelectorAll<HTMLElement>('[data-cw-contact]').forEach((el) => {
    el.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      const href = el.getAttribute('data-cw-contact') || pendingContactHref;
      window.location.assign(href);
    });
  });
}

function ensureInstantPanel(): HTMLDivElement {
  ensureInstantStyles();
  if (instantPanelEl) return instantPanelEl;

  instantPanelEl = document.createElement('div');
  instantPanelEl.className = 'chatwoot-instant-panel';
  instantPanelEl.setAttribute('role', 'dialog');
  instantPanelEl.setAttribute('aria-modal', 'true');
  instantPanelEl.setAttribute('aria-label', 'Support chat');
  instantPanelEl.hidden = true;
  instantPanelEl.innerHTML = `
    <div class="chatwoot-instant-panel__card">
      <div class="chatwoot-instant-panel__header">
        <span class="chatwoot-instant-panel__title">Support</span>
        <button type="button" class="chatwoot-instant-panel__close" aria-label="Close">×</button>
      </div>
      <div class="chatwoot-instant-panel__body">
        <span class="chatwoot-instant-panel__spinner" aria-hidden="true"></span>
        <span>Connecting…</span>
      </div>
    </div>
  `;

  instantPanelEl.querySelector('.chatwoot-instant-panel__close')?.addEventListener('click', () => {
    openSeq += 1;
    hideChatwootInstantPanel();
    try {
      window.$chatwoot?.toggle('close');
    } catch {
      // ignore
    }
    document.body.classList.remove('chatwoot-open');
    document.body.classList.remove('chatwoot-fallback');
  });

  document.body.appendChild(instantPanelEl);
  return instantPanelEl;
}

function connectingPanelHtml(contactHref: string): string {
  return `
    <span class="chatwoot-instant-panel__spinner" aria-hidden="true"></span>
    <span>Connecting…</span>
    <button type="button" class="chatwoot-instant-panel__link" data-cw-contact="${contactHref}">Contact us instead</button>
  `;
}

export function showChatwootInstantPanel(contactHref = '/contact'): void {
  if (typeof window === 'undefined') return;
  pendingContactHref = contactHref;
  document.body.classList.add('chatwoot-open');
  const panel = ensureInstantPanel();
  panel.classList.remove('is-fading');
  setPanelBody(connectingPanelHtml(contactHref));
  panel.hidden = false;
}

export function showChatwootInstantFallback(contactHref = '/contact'): void {
  if (typeof window === 'undefined') return;
  const panel = ensureInstantPanel();
  document.body.classList.add('chatwoot-open');
  document.body.classList.add('chatwoot-fallback');
  panel.classList.remove('is-fading');
  const hide = document.getElementById('hide-chatwoot-blank');
  if (!hide) {
    const style = document.createElement('style');
    style.id = 'hide-chatwoot-blank';
    style.textContent =
      'body.chatwoot-fallback .woot-widget-holder, body.chatwoot-fallback #cw-widget-holder { display: none !important; visibility: hidden !important; opacity: 0 !important; }';
    document.head.appendChild(style);
  }
  setPanelBody(`
    <p>Chat is temporarily unavailable.</p>
    <button type="button" class="chatwoot-instant-panel__link" data-cw-contact="${contactHref}">Contact us</button>
  `);
  panel.hidden = false;
}

export function hideChatwootInstantPanel(): void {
  if (!instantPanelEl) return;
  instantPanelEl.classList.remove('is-fading');
  instantPanelEl.hidden = true;
}

function fadeOutInstantPanel(): void {
  if (!instantPanelEl || instantPanelEl.hidden) return;
  instantPanelEl.classList.add('is-fading');
  window.setTimeout(() => {
    hideChatwootInstantPanel();
  }, 180);
}

function isChatwootWidgetVisible(): boolean {
  const holder = document.querySelector('.woot-widget-holder') as HTMLElement | null;
  if (!holder || holder.classList.contains('woot--hide')) return false;
  const style = getComputedStyle(holder);
  if (style.visibility === 'hidden' || Number(style.opacity) < 0.15) return false;
  const iframe = holder.querySelector('iframe') as HTMLIFrameElement | null;
  if (!iframe) return holder.offsetWidth > 40 && holder.offsetHeight > 40;
  const src = iframe.getAttribute('src') || '';
  if (!src || src === 'about:blank') return false;
  return iframe.offsetWidth > 40 && iframe.offsetHeight > 40;
}

function waitForChatwootWidget(timeoutMs = 2500): Promise<boolean> {
  return new Promise((resolve) => {
    const start = Date.now();
    let stableSince = 0;

    const tick = () => {
      if (isChatwootWidgetVisible()) {
        if (stableSince === 0) stableSince = Date.now();
        if (Date.now() - stableSince >= 120) {
          resolve(true);
          return;
        }
      } else {
        stableSince = 0;
      }

      if (Date.now() - start >= timeoutMs) {
        resolve(isChatwootWidgetVisible());
        return;
      }
      window.setTimeout(tick, 50);
    };
    tick();
  });
}

/** 按需加载 Chatwoot（约 30+ 个 widget JS），首屏不自动拉取 */
export function ensureChatwootLoaded(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.$chatwoot) return Promise.resolve();
  if (loadPromise) return loadPromise;

  loadPromise = new Promise((resolve) => {
    // 跟页面语言走，避免浏览器是中文时客服窗整页中文（国际站应是英文）
    const pageLang = (document.documentElement.lang || 'en').trim().toLowerCase();
    const locale = pageLang.split('-')[0] || 'en';

    window.chatwootSettings = {
      position: 'right',
      type: 'standard',
      launcherTitle: '',
      hideMessageBubble: true,
      showPopoutButton: false,
      locale,
      darkMode: 'light',
    };

    const script = document.createElement('script');
    script.src = `${CHATWOOT_BASE_URL}/packs/js/sdk.js`;
    script.async = true;
    script.onload = () => {
      try {
        window.chatwootSDK?.run({
          websiteToken: CHATWOOT_WEBSITE_TOKEN,
          baseUrl: CHATWOOT_BASE_URL,
        });
      } catch {
        resolve();
        return;
      }
      const waitReady = () => {
        if (window.$chatwoot) {
          resolve();
          return;
        }
        window.setTimeout(waitReady, 40);
      };
      window.setTimeout(() => resolve(), 4000);
      waitReady();
    };
    script.onerror = () => resolve();
    document.body.appendChild(script);
  });

  return loadPromise;
}

export async function openChatwootWidget(contactHref = '/contact'): Promise<void> {
  if (typeof window === 'undefined') return;
  const seq = ++openSeq;

  const alreadyReady = Boolean(window.$chatwoot);
  showChatwootInstantPanel(contactHref);
  document.body.classList.add('chatwoot-open');

  await ensureChatwootLoaded();
  if (seq !== openSeq) return;

  if (!window.$chatwoot) {
    showChatwootInstantFallback(contactHref);
    return;
  }

  document.body.classList.add('chatwoot-open');
  try {
    window.$chatwoot.toggle('open');
  } catch {
    showChatwootInstantFallback(contactHref);
    return;
  }

  const ok = await waitForChatwootWidget(alreadyReady ? 2200 : 4000);
  if (seq !== openSeq) return;

  if (ok) {
    document.body.classList.remove('chatwoot-fallback');
    fadeOutInstantPanel();
  } else {
    // iframe 被 X-Frame-Options / 404 挡住时 holder 可能闪一下——关正式窗，留联系页引导
    try {
      window.$chatwoot?.toggle('close');
    } catch {
      // ignore
    }
    showChatwootInstantFallback(contactHref);
  }
}

/** 悬停/按下/空闲预热 SDK，点击后更快出窗 */
export function preloadChatwoot(): void {
  if (typeof window === 'undefined') return;
  void ensureChatwootLoaded();
}
