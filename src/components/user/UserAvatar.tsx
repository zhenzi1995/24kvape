'use client';

/** 全站统一默认用户头像（不使用 Logto 外链，避免裂图） */
export function UserAvatar({
  className = '',
  size = 34,
}: {
  name?: string;
  picture?: string | null;
  className?: string;
  size?: number;
}) {
  const iconSize = Math.round(size * 0.56);

  return (
    <span
      className={`user-avatar-default ${className}`.trim()}
      style={{ width: size, height: size }}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" width={iconSize} height={iconSize} aria-hidden="true">
        <circle cx="12" cy="8.5" r="3.5" fill="currentColor" />
        <path
          d="M5 19.5c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}
