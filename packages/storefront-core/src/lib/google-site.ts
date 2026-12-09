/**
 * 谷歌站长 / 谷歌统计。只读环境变量，未配置则整段不输出。
 * 换站点时改 .env，不要把 ID 写进组件。
 */

const SITE_VERIFICATION = /^[A-Za-z0-9_-]{8,128}$/;

function readEnv(name: string): string {
  return process.env[name]?.trim() ?? '';
}

/** Search Console 的 HTML 标记 content，不是整段 meta。 */
export function googleSiteVerification(): string {
  const token = readEnv('NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION');
  return SITE_VERIFICATION.test(token) ? token : '';
}
