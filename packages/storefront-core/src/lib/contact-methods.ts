import { CONTACT_CHANNELS } from '@/config/contact-channels';

export type ContactIconId =
  | 'chat'
  | 'telegram'
  | 'x'
  | 'facebook'
  | 'messenger'
  | 'instagram'
  | 'whatsapp'
  | 'line'
  | 'email';

export type ContactMethod = {
  id: string;
  enabled: boolean;
  showInDock: boolean;
  showInFooter: boolean;
  label: string;
  labelKey: string;
  href: string;
  kind: 'chat' | 'link';
  icon: string;
  iconUrl: string;
};

const DOCK_IDS = new Set([
  'chat',
  'telegram',
  'facebook',
  'messenger',
  'email',
  'instagram',
]);

const FOOTER_IDS = new Set([
  'instagram',
  'facebook',
  'messenger',
  'email',
  'telegram',
  'x',
  'whatsapp',
]);

/** 插件还没保存过时，沿用现在的默认入口和环境变量链接 */
export function defaultContactMethods(): ContactMethod[] {
  return CONTACT_CHANNELS.map((channel) => ({
    id: channel.id,
    enabled: true,
    showInDock: DOCK_IDS.has(channel.id),
    showInFooter: FOOTER_IDS.has(channel.id),
    label: '',
    labelKey: channel.labelKey,
    href: channel.href ?? '',
    kind: channel.kind,
    icon: channel.id,
    iconUrl: '',
  }));
}

export function resolveContactMethods(raw: ContactMethod[] | undefined): ContactMethod[] {
  if (!raw || raw.length === 0) return defaultContactMethods();
  return raw;
}

export function dockContactMethods(list: ContactMethod[]): ContactMethod[] {
  return list.filter(
    (item) =>
      item.enabled &&
      item.showInDock &&
      (item.kind === 'chat' || Boolean(item.href) || Boolean(item.iconUrl)),
  );
}

export function footerContactMethods(list: ContactMethod[]): ContactMethod[] {
  return list.filter(
    (item) => item.enabled && item.showInFooter && item.kind === 'link' && Boolean(item.href),
  );
}

export function contactLabel(
  item: ContactMethod,
  translate: (key: 'float.chat') => string,
): string {
  const custom = item.label.trim();
  if (custom) return custom;
  if (item.labelKey) {
    const translated = translate(item.labelKey as 'float.chat');
    if (translated && translated !== item.labelKey) return translated;
  }
  return item.id;
}
