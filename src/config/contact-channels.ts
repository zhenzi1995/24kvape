import { BRAND } from '@/config/brand';

export type ContactChannelId =
  | 'chat'
  | 'telegram'
  | 'x'
  | 'facebook'
  | 'messenger'
  | 'instagram'
  | 'whatsapp'
  | 'line'
  | 'email';

/** WhatsApp 深链；可用 NEXT_PUBLIC_WHATSAPP_URL 覆盖 */
export const WHATSAPP_URL = BRAND.contact.whatsapp;

export type ContactChannel = {
  id: ContactChannelId;
  labelKey: string;
  href?: string;
  kind: 'chat' | 'link';
};

/** 站外客服 / 社交入口；可用环境变量覆盖 */
export const CONTACT_CHANNELS: ContactChannel[] = [
  { id: 'chat', labelKey: 'float.chat', kind: 'chat' },
  {
    id: 'telegram',
    labelKey: 'float.telegram',
    kind: 'link',
    href: BRAND.contact.telegram,
  },
  {
    id: 'x',
    labelKey: 'float.x',
    kind: 'link',
    href: BRAND.contact.x,
  },
  {
    id: 'facebook',
    labelKey: 'float.facebook',
    kind: 'link',
    href: BRAND.contact.facebook,
  },
  {
    id: 'messenger',
    labelKey: 'float.messenger',
    kind: 'link',
    href: BRAND.contact.messenger,
  },
  {
    id: 'instagram',
    labelKey: 'float.instagram',
    kind: 'link',
    href: BRAND.contact.instagram,
  },
  {
    id: 'whatsapp',
    labelKey: 'float.whatsapp',
    kind: 'link',
    href: WHATSAPP_URL,
  },
  {
    id: 'line',
    labelKey: 'float.line',
    kind: 'link',
    href: BRAND.contact.line,
  },
  {
    id: 'email',
    labelKey: 'float.email',
    kind: 'link',
    href: BRAND.contact.email ? `mailto:${BRAND.contact.email}` : '',
  },
];

