import type { AccountMenuIcon } from '@/components/account/account-menu';

/** 个人中心菜单图标（PC 侧栏 / 手机工具列表共用） */
export function AccountMenuIcon({
  name,
  size = 20,
}: {
  name: AccountMenuIcon;
  size?: number;
}) {
  const common = {
    viewBox: '0 0 24 24',
    width: size,
    height: size,
    'aria-hidden': true as const,
  };

  switch (name) {
    case 'overview':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M3 3h8v8H3V3zm10 0h8v8h-8V3zM3 13h8v8H3v-8zm10 0h8v8h-8v-8z"
          />
        </svg>
      );
    case 'orders':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M7 2h10l1.5 4H5.5L7 2zm-2 6h14v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V8zm5 2v8h2v-8h-2zm4 0v8h2v-8h-2z"
          />
        </svg>
      );
    case 'reviews':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2l2.9 5.9 6.5.9-4.7 4.6 1.1 6.5L12 16.9 6.2 20l1.1-6.5L2.6 8.8l6.5-.9L12 2z"
          />
        </svg>
      );
    case 'addresses':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2a7 7 0 0 0-7 7c0 5.25 7 13 7 13s7-7.75 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z"
          />
        </svg>
      );
    case 'settings':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M19.14 12.94c.04-.31.06-.63.06-.94s-.02-.63-.06-.94l2.03-1.58a.5.5 0 0 0 .12-.64l-1.92-3.32a.5.5 0 0 0-.6-.22l-2.39.96c-.5-.39-1.04-.7-1.63-.94l-.36-2.54a.5.5 0 0 0-.5-.42h-3.84a.5.5 0 0 0-.5.42l-.36 2.54c-.59.24-1.13.55-1.63.94l-2.39-.96a.5.5 0 0 0-.6.22L2.71 8.84a.5.5 0 0 0 .12.64l2.03 1.58c-.04.31-.06.63-.06.94s.02.63.06.94L2.83 14.5a.5.5 0 0 0-.12.64l1.92 3.32c.14.24.43.34.68.24l2.39-.96c.5.39 1.04.7 1.63.94l.36 2.54c.05.24.26.42.5.42h3.84c.24 0 .45-.18.5-.42l.36-2.54c.59-.24 1.13-.55 1.63-.94l2.39.96c.25.1.54 0 .68-.24l1.92-3.32a.5.5 0 0 0-.12-.64l-2.03-1.58zM12 15.5A3.5 3.5 0 1 1 12 8.5a3.5 3.5 0 0 1 0 7z"
          />
        </svg>
      );
    case 'help':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm1 15h-2v-2h2v2zm1.07-7.75-.9.92C12.45 10.9 12 11.5 12 13h-2v-.5c0-1.1.45-2.1 1.17-2.83l1.24-1.26A1.99 1.99 0 0 0 12 5a2 2 0 0 0-2 2H8a4 4 0 1 1 6.07 3.25z"
          />
        </svg>
      );
    case 'about':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2a10 10 0 1 0 .01 20.01A10 10 0 0 0 12 2zm1 15h-2v-6h2v6zm0-8h-2V7h2v2z"
          />
        </svg>
      );
    case 'terms':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M6 2h9l5 5v13a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm8 1.5V8h4.5L14 3.5zM8 12h8v2H8v-2zm0 4h8v2H8v-2z"
          />
        </svg>
      );
    case 'privacy':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M12 2L4 5v6c0 5 3.4 9.74 8 11 4.6-1.26 8-6 8-11V5l-8-3zm-1 14.5l-3.5-3.5 1.4-1.4L11 13.7l4.6-4.6 1.4 1.4L11 16.5z"
          />
        </svg>
      );
    case 'logout':
      return (
        <svg {...common}>
          <path
            fill="currentColor"
            d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4v-2H6V6h4V4zm4.5 4.5L19 12l-4.5 3.5V13H9v-2h5.5V8.5z"
          />
        </svg>
      );
    default:
      return null;
  }
}
