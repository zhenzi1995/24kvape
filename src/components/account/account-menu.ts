export type AccountMenuIcon =
  | 'overview'
  | 'orders'
  | 'reviews'
  | 'addresses'
  | 'settings'
  | 'help'
  | 'about'
  | 'terms'
  | 'privacy'
  | 'logout';

export type AccountMenuItem = {
  href: string;
  labelKey: string;
  icon: AccountMenuIcon;
  isActive: (pathname: string) => boolean;
  /** 订单/地址等：点进去才要求登录，个人中心首页本身不鉴权 */
  requiresAuth?: boolean;
};

export const ACCOUNT_MENU_ITEMS: AccountMenuItem[] = [
  { href: '/user', labelKey: 'account.overview', icon: 'overview', isActive: (p) => p === '/user' },
  {
    href: '/user/orders',
    labelKey: 'account.orders',
    icon: 'orders',
    requiresAuth: true,
    isActive: (p) => p.startsWith('/user/orders'),
  },
  {
    href: '/user/reviews',
    labelKey: 'account.reviews',
    icon: 'reviews',
    requiresAuth: true,
    isActive: (p) => p.startsWith('/user/reviews'),
  },
  {
    href: '/user/addresses',
    labelKey: 'account.addresses',
    icon: 'addresses',
    requiresAuth: true,
    isActive: (p) => p.startsWith('/user/addresses'),
  },
  {
    href: '/user/settings',
    labelKey: 'account.settings',
    icon: 'settings',
    requiresAuth: true,
    isActive: (p) => p.startsWith('/user/settings'),
  },
  {
    href: '/support',
    labelKey: 'account.help',
    icon: 'help',
    isActive: (p) => p.startsWith('/support'),
  },
  {
    href: '/about',
    labelKey: 'account.about',
    icon: 'about',
    isActive: (p) => p.startsWith('/about'),
  },
  {
    href: '/policies/terms',
    labelKey: 'account.terms',
    icon: 'terms',
    isActive: (p) => p.startsWith('/policies/terms'),
  },
  {
    href: '/policies/privacy',
    labelKey: 'account.privacy',
    icon: 'privacy',
    isActive: (p) => p.startsWith('/policies/privacy'),
  },
];
