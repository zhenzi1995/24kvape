/** 公开显示时脱敏邮箱（首字符 + ***@域名），与评论后台一致 */
export function maskEmailForPublic(email: string): string {
  if (!email || typeof email !== 'string') return 'u***';
  const at = email.indexOf('@');
  if (at <= 0) return 'u***';
  const local = email.slice(0, at);
  const domain = email.slice(at + 1);
  if (!domain) return 'u***';
  return `${local.slice(0, 1)}***@${domain}`;
}

