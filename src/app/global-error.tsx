'use client';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <div
          style={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            padding: '24px',
            fontFamily:
              '-apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif',
            background: '#f5f5f5',
            color: '#222',
          }}
        >
          <div
            style={{
              width: '100%',
              maxWidth: '420px',
              background: '#fff',
              borderRadius: '14px',
              padding: '28px 24px',
              textAlign: 'center',
              boxShadow: '0 8px 32px rgba(0,0,0,0.08)',
            }}
          >
            <h1 style={{ margin: '0 0 8px', fontSize: '20px' }}>页面加载出错</h1>
            <p style={{ margin: '0 0 20px', fontSize: '14px', color: '#666', lineHeight: 1.6 }}>
              网络或服务暂时不可用，请稍后重试。
            </p>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                border: 'none',
                borderRadius: '999px',
                padding: '10px 24px',
                background: '#fb4a14',
                color: '#fff',
                fontSize: '14px',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              重试
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
