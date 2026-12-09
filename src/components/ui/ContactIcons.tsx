/** 客服渠道图标：侧边悬浮栏、手机客服底部弹层、底部 Tab 共用 */

const ICON_PROPS = { viewBox: '0 0 24 24', 'aria-hidden': true } as const;

/** 耳机（在线客服 / Chat） */
export function SupportIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M12 2C6.48 2 2 6.03 2 11v2c0 2.21 1.79 4 4 4h1v-6H4v-1c0-3.87 3.13-7 8-7s8 3.13 8 7v1h-3v6h1c2.21 0 4-1.79 4-4v-2c0-4.97-4.48-9-10-9zm-1 16h2v2h-2v-2z"
      />
    </svg>
  );
}

export function TelegramIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M9.8 15.4 9.6 19c.4 0 .6-.2.8-.4l2-1.9 4.1 3c.8.4 1.3.2 1.5-.7l2.8-13c.2-.9-.3-1.3-1.1-1L3.4 10c-.9.3-.9.8-.2 1l4.3 1.3 10-6.3c.5-.3.9-.1.5.2z"
      />
    </svg>
  );
}

export function XIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M17.5 3h2.8l-6.1 7 7.2 11h-5.6l-4.4-6.6L6.3 21H3.5l6.5-7.5L3 3h5.8l4 5.9L17.5 3zm-1 16.2h1.6L7.6 4.7H6L16.5 19.2z"
      />
    </svg>
  );
}

export function FacebookIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M14 9h3V6h-3c-2.2 0-4 1.8-4 4v2H8v3h2v7h3v-7h2.6l.4-3H13v-2c0-.6.4-1 1-1z"
      />
    </svg>
  );
}

export function MessengerIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M12 3C6.9 3 2.8 6.7 2.8 11.3c0 2.6 1.3 4.9 3.4 6.4V21l3.1-1.7c.9.2 1.8.4 2.7.4 5.1 0 9.2-3.7 9.2-8.4S17.1 3 12 3zm.9 11.3-2.4-2.5-4.6 2.5 5.1-5.4 2.4 2.5 4.5-2.5-5 5.4z"
      />
    </svg>
  );
}

export function MailIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M4 5h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2zm8 7.2L4.6 7.4 4 8.3l8 5.2 8-5.2-.6-.9L12 12.2z"
      />
    </svg>
  );
}

export function InstagramIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 2a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2H7zm5 2.5A4.5 4.5 0 1 1 7.5 12 4.5 4.5 0 0 1 12 7.5zm0 2A2.5 2.5 0 1 0 14.5 12 2.5 2.5 0 0 0 12 9.5zM17.5 6.75a1 1 0 1 1-1 1 1 1 0 0 1 1-1z"
      />
    </svg>
  );
}

export function LineIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M12 3C6.8 3 2.6 6.6 2.6 11.1c0 2.5 1.3 4.7 3.4 6.2l-.7 2.6 2.8-1.5c1 .3 2.1.5 3.2.5 5.2 0 9.4-3.6 9.4-8.1C20.7 6.6 17.2 3 12 3zm-2.7 9.4H7.4c-.3 0-.5-.2-.5-.5V9c0-.3.2-.5.5-.5s.5.2.5.5v2.4h1.4c.3 0 .5.2.5.5s-.2.5-.5.5zm1.8-.5c0 .3-.2.5-.5.5s-.5-.2-.5-.5V9c0-.3.2-.5.5-.5s.5.2.5.5v2.9zm3.6.5c0 .2-.1.3-.2.4l-1.6-2.1V12c0 .3-.2.5-.5.5s-.5-.2-.5-.5V9c0-.2.1-.4.3-.4.2-.1.4 0 .5.2l1.6 2.1V9c0-.3.2-.5.5-.5s.5.2.5.5v2.9zm2.8 0h-2c-.3 0-.5-.2-.5-.5s.2-.5.5-.5h1.5v-.7h-1.5c-.3 0-.5-.2-.5-.5s.2-.5.5-.5h1.5V9.5h-1.5c-.3 0-.5-.2-.5-.5s.2-.5.5-.5h2c.3 0 .5.2.5.5v.6c0 .1 0 .3-.2.3.1.1.2.2.2.4v1.1c0 .3-.2.5-.5.5z"
      />
    </svg>
  );
}

export function WhatsAppIcon() {
  return (
    <svg {...ICON_PROPS}>
      <path
        fill="currentColor"
        d="M12.04 2c-5.46 0-9.91 4.43-9.91 9.9 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.9-4.44 9.9-9.91C21.94 6.43 17.5 2 12.04 2zm5.8 14.03c-.24.68-1.4 1.25-1.94 1.33-.5.07-1.13.1-1.82-.11-.42-.13-.96-.31-1.65-.61-2.9-1.25-4.79-4.18-4.93-4.37-.14-.19-1.15-1.53-1.15-2.92s.73-2.07.99-2.35c.26-.28.56-.35.75-.35.19 0 .37 0 .54.01.17.01.4-.07.63.48.24.56.81 1.98.88 2.12.07.14.12.31.02.5-.1.19-.14.31-.28.48-.14.17-.29.37-.42.5-.14.14-.28.29-.12.56.16.28.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.14.43.12.59-.07.16-.19.68-.79.86-1.06.18-.27.36-.23.61-.14.25.09 1.58.75 1.85.88.27.14.45.21.52.32.07.12.07.68-.17 1.36z"
      />
    </svg>
  );
}

/** 按预设图标名取图标；上传了自定义图时优先用图片 */
export function ContactChannelIcon({
  icon,
  iconUrl,
}: {
  icon: string;
  iconUrl?: string;
}) {
  if (iconUrl) {
    return <img className="contact-channel-img" src={iconUrl} alt="" />;
  }
  if (icon === 'telegram') return <TelegramIcon />;
  if (icon === 'x') return <XIcon />;
  if (icon === 'facebook') return <FacebookIcon />;
  if (icon === 'messenger') return <MessengerIcon />;
  if (icon === 'email') return <MailIcon />;
  if (icon === 'instagram') return <InstagramIcon />;
  if (icon === 'whatsapp') return <WhatsAppIcon />;
  if (icon === 'line') return <LineIcon />;
  return <SupportIcon />;
}
