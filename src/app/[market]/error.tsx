'use client';

/** 市场段错误：头尾由 layout 保留，只换中间内容 */
export default function MarketError({
  error,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="page-error">
      <div className="page-error-card">
        <h1>Something went wrong</h1>
        <p>The page failed to load. Please try again.</p>
        {process.env.NODE_ENV === 'development' && error?.message ? (
          <p className="page-error-detail">{error.message}</p>
        ) : null}
        <div className="page-error-actions">
          <button
            type="button"
            className="page-error-btn"
            onClick={() => window.location.reload()}
          >
            Retry
          </button>
        </div>
      </div>
    </div>
  );
}
