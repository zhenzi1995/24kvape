import { getCountry } from '@/config/store.config';

export interface GeoCountry {
  /** 已开站的国家码；访客在未开站国家时为 null */
  countryCode: string | null;
  /** 原始检测到的国家码 */
  detected: string | null;
}

export const geo = {
  /**
   * 访客国家：nginx 读 Cloudflare 的 CF-IPCountry 头，经同源 /_geo 返回 {"detected":"JP"}。
   */
  async country(): Promise<GeoCountry> {
    let detected: string | null = null;
    try {
      const res = await fetch('/_geo', { cache: 'no-store' });
      if (res.ok) {
        const json = (await res.json()) as { detected?: string | null };
        const code = String(json.detected ?? '').toUpperCase();
        if (/^[A-Z]{2}$/.test(code) && code !== 'XX' && code !== 'T1') detected = code;
      }
    } catch {
      detected = null;
    }
    return { countryCode: detected && getCountry(detected) ? detected : null, detected };
  },
};
