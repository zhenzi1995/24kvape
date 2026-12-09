'use client';

interface MoreButtonProps {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  /** 外层容器额外 class（如 store-more-wrap） */
  wrapClassName?: string;
}

/** 「查看更多」按钮（首页 / 集合 / Store 列表共用） */
export function MoreButton({ label, onClick, disabled, wrapClassName }: MoreButtonProps) {
  return (
    <div className={`more-wrap${wrapClassName ? ` ${wrapClassName}` : ''}`}>
      <button
        className="more-btn"
        type="button"
        onClick={onClick}
        disabled={disabled}
        aria-disabled={disabled}
      >
        {label}
        <svg viewBox="0 0 1024 1024" aria-hidden="true">
          <path d="M846.6 329.7c19.9-17.2 49.9-15 67.1 4.9 15.4 17.9 15.2 44 0.5 61.6l-5.4 5.5-365.3 315.5c-15.9 13.7-38.5 15.2-55.8 4.6l-6.3-4.6-366.1-315.5c-19.9-17.1-22.1-47.2-5-67 15.4-17.9 41.3-21.5 60.8-9.6l6.2 4.6 335.1 288.7 334.2-288.7z" />
        </svg>
      </button>
    </div>
  );
}
