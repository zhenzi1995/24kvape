'use client';

type StatusToastProps = {
  message: string | null;
  className?: string;
  icon?: string | null;
};

/** 全局统一的底部状态提示条 */
export function StatusToast({
  message,
  className = 'cart-add-toast',
  icon = '✓',
}: StatusToastProps) {
  if (!message) return null;

  return (
    <div className={className} role="status" aria-live="polite">
      {icon ? (
        <span className="cart-add-toast-icon" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      <span className="cart-add-toast-text">{message}</span>
    </div>
  );
}
