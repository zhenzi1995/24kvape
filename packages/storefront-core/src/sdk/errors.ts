/**
 * 「命令」类方法（提交评论、下单…）失败时抛出；
 * 「查询」类方法（列表、详情…）不抛，失败返回 null / 空值，调用方只需处理有无数据。
 */
export class ApiError extends Error {
  constructor(
    message: string,
    readonly status = 500,
    readonly code?: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error && error.message ? error.message : fallback;
}

/** 带「逐条错误文案」的 ApiError（结账流程用） */
export class MessagesError extends ApiError {
  constructor(readonly errors: string[], status = 400) {
    super(errors.join('；'), status);
    this.name = 'MessagesError';
  }
}
