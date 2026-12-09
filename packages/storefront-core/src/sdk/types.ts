import type { ChannelSlug, LanguageCode } from '@/config/store.config';

/**
 * 每个请求都可以显式指定渠道 / 语言；不传就按浏览器当前页面自动推断
 * （渠道看 URL 前缀，语言看 cookie → localStorage → 市场默认语言）。
 */
export interface Scope {
  channel?: ChannelSlug | string;
  lang?: LanguageCode;
}

/** 登录用户的 Logto 令牌；写操作 / 个人数据接口必传 */
export interface AuthTokens {
  accessToken: string;
  idToken?: string;
}

export interface ResolvedScope {
  channel: ChannelSlug;
  lang: LanguageCode;
}
