type AnyFn = (...args: never[]) => unknown;

/** 把同步/异步方法统一成 Promise 方法 */
export type Async<M> = {
  [K in keyof M]: M[K] extends (...args: infer A) => infer R
    ? (...args: A) => Promise<Awaited<R>>
    : never;
};

/**
 * 按需加载一个模块并把它的方法暴露成异步方法。
 * 首屏 bundle 里只有这层薄壳，真正的实现（GraphQL 查询、业务规则）第一次调用时才下载。
 */
export function lazyModule<M extends Record<string, AnyFn>>(
  load: () => Promise<M>,
): Async<M> {
  let loading: Promise<M> | undefined;
  return new Proxy({} as Async<M>, {
    get:
      (_target, key: string) =>
      async (...args: unknown[]) => {
        loading ??= load();
        const mod = await loading;
        return (mod[key] as (...a: unknown[]) => unknown)(...args);
      },
  });
}
