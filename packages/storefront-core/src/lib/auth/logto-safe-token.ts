/**
 * 安全获取 Logto access token。
 * client 未就绪或 refresh 失败（400 / invalid_grant 等）时返回 null，
 * 避免未捕获异常触发 Next 错误浮层。
 */
export async function safeGetAccessToken(
  client: {
    getAccessToken: (resource?: string) => Promise<string>;
  } | null,
  resource?: string,
): Promise<string | null> {
  if (!client) return null;
  try {
    const token = resource
      ? await client.getAccessToken(resource)
      : await client.getAccessToken();
    return token || null;
  } catch {
    return null;
  }
}

/** 取 Logto 令牌（access + 可选 id token），给 SDK 的写操作 / 个人数据接口用；取不到返回 null */
export async function safeGetAuthTokens(
  client: {
    getAccessToken: (resource?: string) => Promise<string>;
    getIdToken?: () => Promise<string | undefined | null>;
  } | null,
  opts: { withIdToken?: boolean } = {},
): Promise<{ accessToken: string; idToken?: string } | null> {
  const accessToken = await safeGetAccessToken(client);
  if (!accessToken) return null;
  if (!opts.withIdToken || !client?.getIdToken) return { accessToken };
  const idToken = await client.getIdToken().catch(() => undefined);
  return idToken ? { accessToken, idToken } : { accessToken };
}
