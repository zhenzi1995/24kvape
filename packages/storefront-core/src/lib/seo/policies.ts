import { brandify } from '@/config/brand';
/**
 * 政策页文案（结构对标 Vape UK Customer Service：Privacy / Terms / Returns / FAQ）
 * 品牌与联系方式已改为 {brand}
 */

import type { LanguageCode } from '@/config/store.config';
import { translate } from '@/i18n/translate';
import { POLICY_DOCS_EU } from '@/lib/seo/policies-eu';
import type { PolicyDoc, PolicySlug } from '@/lib/seo/policy-types';

export type { PolicyDoc, PolicySection, PolicySlug } from '@/lib/seo/policy-types';

/** 页脚文案 key → 用于非 en/ja 时本地化标题 */
const POLICY_TITLE_KEYS: Partial<Record<PolicySlug, string>> = {
  privacy: 'footer.privacy',
  terms: 'footer.terms',
  'health-privacy': 'footer.healthPrivacy',
  returns: 'footer.link.returns',
  shipping: 'footer.link.shipping',
  about: 'footer.link.about',
  affiliate: 'footer.link.affiliate',
  careers: 'footer.link.careers',
  news: 'footer.link.news',
  ip: 'footer.link.ip',
  recall: 'footer.link.recall',
  prohibited: 'footer.link.prohibited',
  faq: 'footer.link.helpCenter',
  security: 'footer.link.security',
  'buyer-protection': 'footer.link.buyerProtection',
  'how-to-order': 'footer.link.howToOrder',
  payment: 'tips.payment',
  'after-sales': 'tips.afterSales',
};

const POLICY_DOCS_EN_RAW: Record<PolicySlug, PolicyDoc> = {
  privacy: {
    slug: 'privacy',
    title: 'Privacy Policy',
    description:
      'How {brand} collects, uses and protects your personal information when you shop online.',
    sections: [
      {
        heading: 'Overview',
        paragraphs: [
          '{brand} ("we", "us", "our") respects your privacy. This Privacy Policy explains what information we collect when you use our online vape shop, how we use it, and the choices you have.',
          'By placing an order or creating an account, you agree to the practices described here. If you do not agree, please do not use our website.',
        ],
      },
      {
        heading: 'Information we collect',
        paragraphs: ['We may collect:'],
        list: [
          'Identity and contact details (name, email, phone, delivery address)',
          'Order and payment-related information (we do not store full card numbers when using third-party processors)',
          'Account preferences, language and shipping country',
          'Technical data such as IP address, browser type and pages visited (via cookies and similar tools)',
          'Customer support messages you send us',
        ],
      },
      {
        heading: 'How we use your information',
        list: [
          'To process and deliver your orders',
          'To provide customer support and after-sales service',
          'To improve our website, products and marketing (where permitted)',
          'To meet legal, tax and age-verification obligations',
          'To prevent fraud and protect our store and customers',
        ],
      },
      {
        heading: 'Cookies',
        paragraphs: [
          'We use cookies and similar technologies for essential site functions (cart, login, language), analytics and, where allowed, marketing. You can control cookies in your browser settings. Disabling some cookies may affect how the store works.',
        ],
      },
      {
        heading: 'Sharing your data',
        paragraphs: [
          'We share data only with trusted partners who help us operate the store — for example payment providers, shipping carriers, email/SMS tools and analytics — and only as needed to provide the service. We do not sell your personal information.',
        ],
      },
      {
        heading: 'Your rights',
        paragraphs: [
          'Depending on your location, you may have rights to access, correct, delete or restrict processing of your personal data, and to object to certain uses. Contact us to exercise these rights.',
        ],
      },
      {
        heading: 'Contact',
        paragraphs: [
          'For privacy questions, contact {brand} support via the Contact page or in-site chat. We will respond as soon as reasonably possible.',
        ],
      },
    ],
  },
  terms: {
    slug: 'terms',
    title: 'Terms of Service',
    description:
      'Terms of use for shopping at {brand} — eligibility, orders, products and acceptable use.',
    sections: [
      {
        heading: 'Agreement',
        paragraphs: [
          'These Terms of Service (“Terms”) govern your use of the {brand} website and any purchase you make. By accessing the site or placing an order, you accept these Terms.',
        ],
      },
      {
        heading: 'Age & eligibility',
        paragraphs: [
          'Nicotine products are intended for adults only. You must be of legal age in your country of residence to browse or purchase. We may refuse or cancel orders if age cannot be verified.',
        ],
      },
      {
        heading: 'Products & descriptions',
        paragraphs: [
          'We aim to describe products accurately. Images are illustrative; packaging and flavour availability may vary by region and stock. Prices and promotions can change without notice until checkout is completed.',
        ],
      },
      {
        heading: 'Orders & payment',
        paragraphs: [
          'An order is an offer to buy. We may accept or decline it (for example due to stock, payment failure, shipping restrictions or suspected fraud). Payment methods shown at checkout may include online payment and cash on delivery where available.',
        ],
      },
      {
        heading: 'Shipping restrictions',
        paragraphs: [
          'Some products or payment methods may be unavailable in certain countries or regions. It is your responsibility to ensure imports of nicotine products are legal where you live.',
        ],
      },
      {
        heading: 'Intellectual property',
        paragraphs: [
          'Site content, branding and logos belong to {brand} or our licensors. You may not copy or reuse them without permission.',
        ],
      },
      {
        heading: 'Limitation of liability',
        paragraphs: [
          'To the fullest extent permitted by law, {brand} is not liable for indirect or consequential losses arising from use of the site or products. Nothing in these Terms excludes liability that cannot be excluded by law.',
        ],
      },
      {
        heading: 'Changes',
        paragraphs: [
          'We may update these Terms from time to time. Continued use of the site after changes means you accept the updated Terms.',
        ],
      },
    ],
  },
  returns: {
    slug: 'returns',
    title: 'Returns Policy',
    description:
      '{brand} returns and refunds for damaged goods, non-delivery and after-sales support.',
    sections: [
      {
        heading: 'Overview',
        paragraphs: [
          'We want you to be happy with your order. Because disposable vapes and nicotine products are consumables and subject to hygiene rules, returns are limited to the cases below.',
        ],
      },
      {
        heading: 'Damaged or faulty items',
        paragraphs: [
          'If an item arrives damaged or does not work as described, contact us within a reasonable time of delivery with your order number and clear photos/video. Eligible damaged items can be returned or replaced under our after-sales policy.',
        ],
      },
      {
        heading: 'Non-delivery',
        paragraphs: [
          'If tracking shows no meaningful update for 15 days after dispatch, you may request a refund or reshipment after we investigate with the carrier.',
        ],
      },
      {
        heading: 'Change of mind',
        paragraphs: [
          'Opened nicotine pouches, opened disposable devices and used products generally cannot be returned for change of mind. Unopened items may be considered case by case if local law requires a cooling-off period.',
        ],
      },
      {
        heading: 'How to start a return',
        list: [
          'Contact {brand} support (Contact page or chat) with your order number',
          'Describe the issue and attach photos if relevant',
          'Wait for approval and return instructions before sending anything back',
          'Do not return products to an address unless we confirm it',
        ],
      },
      {
        heading: 'Refunds',
        paragraphs: [
          'Approved refunds are issued to the original payment method where possible. Processing times depend on your bank or payment provider.',
        ],
      },
    ],
  },
  shipping: {
    slug: 'shipping',
    title: 'Delivery Information',
    description:
      '{brand} shipping options, dispatch times and delivery expectations for online vape orders.',
    sections: [
      {
        heading: 'Dispatch',
        paragraphs: [
          'Local warehouse orders typically ship within 24 hours on business days. Delivery can be as fast as about 3 business days depending on destination and carrier performance.',
        ],
      },
      {
        heading: 'Tracking',
        paragraphs: [
          'When a tracking number is available, we share it so you can follow your parcel. Remote areas and peak seasons may take longer.',
        ],
      },
      {
        heading: 'Packaging',
        paragraphs: [
          'Orders are sent in discreet packaging where practical. Please ensure your delivery address is complete and accurate at checkout.',
        ],
      },
      {
        heading: 'Issues',
        paragraphs: [
          'If your parcel is delayed, lost or arrives damaged, contact support with your order number. See also our Returns Policy.',
        ],
      },
    ],
  },
  payment: {
    slug: 'payment',
    title: 'Payment Methods',
    description:
      'How to pay at {brand} — online payment and cash on delivery options.',
    sections: [
      {
        heading: 'Available methods',
        paragraphs: [
          'Checkout may offer online payment and cash on delivery (COD) where supported for your shipping country. Online payment may include extra promotional discounts when shown at checkout.',
        ],
      },
      {
        heading: 'Security',
        paragraphs: [
          'Card and online payments are processed by trusted payment partners. {brand} does not store full payment card numbers on our servers.',
        ],
      },
      {
        heading: 'Failed payments',
        paragraphs: [
          'If a payment fails, the order may not be confirmed. Try another method or contact support for help.',
        ],
      },
    ],
  },
  'after-sales': {
    slug: 'after-sales',
    title: 'After-Sales & Warranty',
    description:
      '{brand} after-sales support for damaged goods, quality issues and delivery problems.',
    sections: [
      {
        heading: 'Support',
        paragraphs: [
          'Our after-sales team helps with damaged items, quality concerns and delivery problems. Reach us via Contact or in-site chat with your order number.',
        ],
      },
      {
        heading: 'What we cover',
        list: [
          'Damaged items on arrival (with evidence)',
          'Devices that fail under normal use within a reasonable warranty window for eligible products',
          'Missing items confirmed against the packing list',
          'Tracking with no update for 15 days — refund request may apply after investigation',
        ],
      },
      {
        heading: 'What we do not cover',
        list: [
          'Damage from misuse, water, or unauthorized modification',
          'Empty or nearly empty devices returned without a verified fault',
          'Issues reported long after delivery without supporting evidence',
        ],
      },
    ],
  },
  faq: {
    slug: 'faq',
    title: 'Frequently Asked Questions',
    description:
      'Help Centre FAQs about shopping at {brand} — delivery, payment, returns, authenticity and product safety.',
    sections: [
      {
        heading: 'Who is {brand}?',
        paragraphs: [
          '{brand} is an online vape shop selling genuine disposable vapes, pod kits and accessories with verified reviews and secure checkout.',
        ],
      },
      {
        heading: 'Do you sell disposable vapes online?',
        paragraphs: [
          'Yes. You can buy disposable vapes and devices online at {brand}, including best sellers, top-rated picks and local-warehouse stock.',
        ],
      },
      {
        heading: 'How fast is shipping / delivery?',
        paragraphs: [
          'Local warehouse orders typically ship within 24 hours, with delivery in as fast as 3 business days depending on your region. Orders are sent in discreet packaging where practical.',
        ],
      },
      {
        heading: 'Are {brand} products authentic?',
        paragraphs: [
          'Yes. We sell authentic brand products. Check quality guarantees and verified purchaser reviews on product pages.',
        ],
      },
      {
        heading: 'What payment methods are supported?',
        paragraphs: [
          'Online payment and cash on delivery are supported on eligible orders. Online payment may include extra discounts when shown at checkout.',
        ],
      },
      {
        heading: 'Can I return a disposable vape?',
        paragraphs: [
          'Damaged items can be returned under our Returns and After-Sales policies. If tracking has no update for 15 days, you may request a refund after investigation. Opened nicotine products are generally not returnable for change of mind.',
        ],
      },
      {
        heading: 'Is there an age restriction?',
        paragraphs: [
          'Yes. Nicotine products are for adults of legal age only. We may refuse or cancel orders if age cannot be verified.',
        ],
      },
      {
        heading: 'How do I contact support?',
        paragraphs: [
          'Use the Contact page or in-site chat. Include your order number for faster help with delivery, payment or after-sales issues.',
        ],
      },
      {
        heading: 'Important safety information',
        paragraphs: [
          'Nicotine products contain nicotine, which is addictive, and should only be used by adults of legal age. Keep products away from children and pets. If you have health concerns, seek medical advice before use.',
        ],
      },
    ],
  },
  about: {
    slug: 'about',
    title: 'About {brand}',
    description:
      'Learn who {brand} is and how we run an online vape shop focused on authentic products and clear service.',
    sections: [
      {
        heading: 'Our store',
        paragraphs: [
          '{brand} is an online vape shop offering disposable vapes, pod kits and related accessories. We focus on authentic stock, verified reviews, secure checkout and clear shipping information.',
        ],
      },
      {
        heading: 'What we stand for',
        list: [
          'Adult customers only — nicotine products are for legal-age adults',
          'Transparent product information and pricing at checkout',
          'Customer support via Contact and in-site chat',
          'After-sales help for damaged goods and delivery issues',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'Affiliate & Influencer Program',
    description:
      'Partner with {brand} as an affiliate or influencer to promote eligible products where advertising rules allow.',
    sections: [
      {
        heading: 'Overview',
        paragraphs: [
          'Our affiliate and influencer program is for creators and partners who want to introduce {brand} to adult audiences in markets where nicotine advertising is permitted.',
        ],
      },
      {
        heading: 'Rules',
        list: [
          'You must comply with local advertising and age-gating laws',
          'Do not promote nicotine products to minors',
          'Do not make medical claims about nicotine products',
          'Use only approved creatives and disclosure language when required',
        ],
      },
      {
        heading: 'Apply',
        paragraphs: [
          'Contact {brand} support with your platform, audience location and sample content. We will reply if your profile fits current openings.',
        ],
      },
    ],
  },
  careers: {
    slug: 'careers',
    title: 'Careers',
    description: 'Join {brand} — open roles and how to apply.',
    sections: [
      {
        heading: 'Working with us',
        paragraphs: [
          'We occasionally hire for customer support, operations, content and engineering roles related to our online store.',
        ],
      },
      {
        heading: 'How to apply',
        paragraphs: [
          'Send a short introduction and CV via the Contact page. Include the role you are interested in and your preferred location or remote setup.',
        ],
      },
    ],
  },
  news: {
    slug: 'news',
    title: 'News',
    description: '{brand} news, store updates and service notices.',
    sections: [
      {
        heading: 'Updates',
        paragraphs: [
          'Store news, shipping notices and product updates will be posted here as they become available. For urgent order help, use Contact or chat instead.',
        ],
      },
    ],
  },
  ip: {
    slug: 'ip',
    title: 'Intellectual Property Policy',
    description:
      'How {brand} protects brands, trademarks and copyright on our website.',
    sections: [
      {
        heading: 'Our content',
        paragraphs: [
          '{brand} branding, site layout, product photography we create, and written content are protected by intellectual property laws. You may not copy or reuse them without written permission.',
        ],
      },
      {
        heading: 'Brand partners',
        paragraphs: [
          'Product names and logos belonging to third-party brands remain the property of their owners. We sell authentic goods and do not claim ownership of those marks.',
        ],
      },
      {
        heading: 'Report infringement',
        paragraphs: [
          'If you believe content on {brand} infringes your rights, contact us with URLs, proof of ownership and a description of the issue. We will review and take appropriate action.',
        ],
      },
    ],
  },
  recall: {
    slug: 'recall',
    title: 'Product Recalls & Safety',
    description:
      'Safety information and how {brand} handles product recalls.',
    sections: [
      {
        heading: 'Safety first',
        paragraphs: [
          'Nicotine products must be used only by legal-age adults. Keep devices and pouches away from children and pets. Follow manufacturer instructions on each product page.',
        ],
      },
      {
        heading: 'Recalls',
        paragraphs: [
          'If a brand or regulator announces a recall affecting products we sold, we will publish guidance here and contact affected customers when we have order records and contact details.',
        ],
      },
      {
        heading: 'Report a safety issue',
        paragraphs: [
          'Stop using the product and contact {brand} support with your order number, batch/lot details if available, and photos. Seek medical advice for any health emergency.',
        ],
      },
    ],
  },
  prohibited: {
    slug: 'prohibited',
    title: 'Prohibited Products',
    description:
      'Items and activities {brand} does not allow on our store.',
    sections: [
      {
        heading: 'What we do not sell or allow',
        list: [
          'Sales to anyone under the legal age for nicotine products',
          'Counterfeit or clearly illegal goods',
          'Products banned for import or sale in the destination country',
          'Misuse of payment methods or fraudulent orders',
        ],
      },
      {
        heading: 'Customer responsibility',
        paragraphs: [
          'You are responsible for checking that buying and receiving nicotine products is legal where you live. We may cancel orders that appear to violate local rules or our policies.',
        ],
      },
    ],
  },
  security: {
    slug: 'security',
    title: 'Security Center',
    description:
      'How {brand} helps keep your account and payments safer.',
    sections: [
      {
        heading: 'Account safety',
        list: [
          'Use a strong unique password for your {brand} account',
          'Do not share login codes or passwords with anyone',
          'Sign out on shared devices',
          'Contact us immediately if you see unfamiliar orders',
        ],
      },
      {
        heading: 'Payments',
        paragraphs: [
          'Online payments are processed by trusted payment partners. {brand} does not store full card numbers on our servers.',
        ],
      },
      {
        heading: 'Phishing',
        paragraphs: [
          'We will never ask you to send your full card number or password by email or chat. If something looks suspicious, do not click links — contact us through the official site.',
        ],
      },
    ],
  },
  'buyer-protection': {
    slug: 'buyer-protection',
    title: '{brand} Buyer Protection',
    description:
      'How we protect buyers for delivery problems and damaged goods.',
    sections: [
      {
        heading: 'What is covered',
        list: [
          'Items damaged on arrival when reported with evidence',
          'Missing items confirmed against the packing list',
          'No meaningful tracking update for 15 days after dispatch — refund or reship after investigation',
        ],
      },
      {
        heading: 'How to claim',
        paragraphs: [
          'Open Contact or chat with your order number and photos. Do not return products until we confirm instructions. See also Returns and After-Sales policies.',
        ],
      },
    ],
  },
  'health-privacy': {
    slug: 'health-privacy',
    title: 'Consumer Health Data Privacy',
    description:
      'How {brand} treats consumer health-related data in connection with nicotine products.',
    sections: [
      {
        heading: 'Scope',
        paragraphs: [
          'This notice supplements our Privacy Policy for any consumer health-related information we may process (for example age verification signals or support messages that mention health).',
        ],
      },
      {
        heading: 'Use of data',
        list: [
          'To verify legal age where required',
          'To respond to support requests you initiate',
          'To meet legal and safety obligations',
          'Not for selling your health data to third parties',
        ],
      },
      {
        heading: 'Your choices',
        paragraphs: [
          'You may request access or deletion of personal data as described in the Privacy Policy, subject to legal retention requirements. Contact {brand} support to exercise these rights.',
        ],
      },
    ],
  },
  'how-to-order': {
    slug: 'how-to-order',
    title: 'How to Order',
    description: 'A short guide to placing an order on {brand}.',
    sections: [
      {
        heading: 'Steps',
        list: [
          'Browse products or search for the device you want',
          'Select flavour / options and add to cart',
          'Go to checkout, confirm shipping country and address',
          'Choose online payment or cash on delivery where available',
          'Place the order and keep your order number for tracking and support',
        ],
      },
      {
        heading: 'Need help?',
        paragraphs: [
          'Visit Help Center & FAQ or Contact support if checkout fails or you have a delivery question.',
        ],
      },
    ],
  },
};
export const POLICY_DOCS_EN = brandify(POLICY_DOCS_EN_RAW);

const POLICY_DOCS_JA_RAW: Record<PolicySlug, PolicyDoc> = {
  privacy: {
    slug: 'privacy',
    title: 'プライバシーポリシー',
    description:
      '{brand}がオンラインショップで収集・利用・保護する個人情報についての方針です。',
    sections: [
      {
        heading: '概要',
        paragraphs: [
          '{brand}（以下「当社」）はお客様のプライバシーを尊重します。本ポリシーは、当店をご利用いただく際にどのような情報を収集し、どのように利用するかを説明します。',
          'ご注文やアカウント作成により、本ポリシーの内容に同意したものとみなします。同意できない場合は本サイトをご利用にならないでください。',
        ],
      },
      {
        heading: '収集する情報',
        list: [
          '氏名・メール・電話・配送先などの連絡先情報',
          '注文・決済関連情報（第三者決済を利用する場合、カード番号全文は保存しません）',
          '言語・配送国などの設定',
          'IPアドレス・ブラウザ種別・閲覧ページなどの技術情報（Cookie等）',
          'サポートへのお問い合わせ内容',
        ],
      },
      {
        heading: '利用目的',
        list: [
          '注文の処理・配送',
          'カスタマーサポート・アフターサービス',
          'サイト・商品・マーケティングの改善（法令の範囲内）',
          '法令・税務・年齢確認への対応',
          '不正防止と店舗・お客様の保護',
        ],
      },
      {
        heading: 'Cookie',
        paragraphs: [
          'カート・ログイン・言語など必須機能、分析、許可された範囲でのマーケティングにCookieを使用します。ブラウザ設定で制御できますが、一部無効化するとサイトが正しく動作しない場合があります。',
        ],
      },
      {
        heading: '第三者提供',
        paragraphs: [
          '決済・配送・メール/SMS・分析など、運営に必要な信頼できるパートナーに限り、必要な範囲で情報を共有します。個人情報の販売は行いません。',
        ],
      },
      {
        heading: 'お問い合わせ',
        paragraphs: [
          'プライバシーに関するご質問は、お問い合わせページまたはサイト内チャットまでご連絡ください。',
        ],
      },
    ],
  },
  terms: {
    slug: 'terms',
    title: '利用規約',
    description: '{brand}サイトのご利用およびご購入に関する条件です。',
    sections: [
      {
        heading: '同意',
        paragraphs: [
          '本利用規約は{brand}サイトの利用およびご購入に適用されます。サイトへのアクセスまたは注文により、本規約に同意したものとします。',
        ],
      },
      {
        heading: '年齢・資格',
        paragraphs: [
          'ニコチン製品は成人向けです。居住国で合法な年齢に達している必要があります。年齢確認ができない場合、注文をお断り・キャンセルすることがあります。',
        ],
      },
      {
        heading: '商品・表示',
        paragraphs: [
          '正確な表示に努めますが、画像はイメージです。地域・在庫によりパッケージやフレーバーが異なる場合があります。チェックアウト完了までは価格・キャンペーンが変更されることがあります。',
        ],
      },
      {
        heading: '注文・支払い',
        paragraphs: [
          'ご注文は購入の申し出です。在庫・決済失敗・配送制限・不正の疑いなどにより、受諾または拒否する場合があります。オンライン決済および対象地域での代金引換に対応します。',
        ],
      },
      {
        heading: '配送制限',
        paragraphs: [
          '国・地域により商品や決済手段が利用できない場合があります。ニコチン製品の輸入が合法であることはお客様の責任となります。',
        ],
      },
      {
        heading: '変更',
        paragraphs: [
          '本規約は随時更新することがあります。更新後もサイトをご利用いただく場合、改定後の規約に同意したものとします。',
        ],
      },
    ],
  },
  returns: {
    slug: 'returns',
    title: '返品ポリシー',
    description: '破損・未着・アフターに関する{brand}の返品・返金方針です。',
    sections: [
      {
        heading: '概要',
        paragraphs: [
          '使い捨て電子タバコ等は消耗品であり衛生上の理由から、返品は以下の場合に限定されます。',
        ],
      },
      {
        heading: '破損・不良',
        paragraphs: [
          '到着時の破損や説明どおりに動作しない場合は、注文番号と写真・動画を添えて合理的な期間内にご連絡ください。対象の場合、アフターポリシーに基づき返品・交換します。',
        ],
      },
      {
        heading: '未着',
        paragraphs: [
          '発送後15日間追跡情報が更新されない場合、調査のうえ返金または再送を申請できます。',
        ],
      },
      {
        heading: 'お客様都合',
        paragraphs: [
          '開封済みのニコチン製品・使用済みデバイスは原則返品不可です。法令でクーリングオフが求められる場合は個別に対応します。',
        ],
      },
      {
        heading: '手続き',
        list: [
          '注文番号を添えてサポートへ連絡',
          '内容を説明し必要なら写真を添付',
          '承認と返送先の指示を待ってから返送',
          '当社確認前に勝手に返送しない',
        ],
      },
    ],
  },
  shipping: {
    slug: 'shipping',
    title: '配送について',
    description: '{brand}の発送・配送目安と追跡について。',
    sections: [
      {
        heading: '発送',
        paragraphs: [
          '国内倉庫注文は通常営業日24時間以内に発送します。お届けは地域により最短約3営業日です。',
        ],
      },
      {
        heading: '追跡',
        paragraphs: [
          '追跡番号が利用可能になり次第ご案内します。離島・繁忙期は遅延する場合があります。',
        ],
      },
      {
        heading: '梱包',
        paragraphs: [
          '可能な範囲で控えめな梱包でお届けします。チェックアウト時に住所を正確にご入力ください。',
        ],
      },
    ],
  },
  payment: {
    slug: 'payment',
    title: 'お支払い方法',
    description: 'オンライン決済および代金引換について。',
    sections: [
      {
        heading: '利用可能な方法',
        paragraphs: [
          'チェックアウトではオンライン決済と、対応国での代金引換（COD）を選択できる場合があります。オンライン決済では追加割引が表示されることがあります。',
        ],
      },
      {
        heading: 'セキュリティ',
        paragraphs: [
          'カード等のオンライン決済は信頼できる決済パートナーが処理します。カード番号全文は当社サーバーに保存しません。',
        ],
      },
    ],
  },
  'after-sales': {
    slug: 'after-sales',
    title: 'アフターサービス',
    description: '破損・品質・配送トラブルに関するアフター対応。',
    sections: [
      {
        heading: 'サポート',
        paragraphs: [
          '破損・品質・配送の問題は、注文番号を添えてお問い合わせまたはチャットまでご連絡ください。',
        ],
      },
      {
        heading: '対象',
        list: [
          '到着時破損（証拠あり）',
          '通常使用での故障（対象商品・合理的期間）',
          '梱包リストに対する欠品',
          '追跡15日未更新 — 調査後に返金申請可',
        ],
      },
      {
        heading: '対象外',
        list: [
          '誤使用・水没・改造による損傷',
          '故障未確認の空に近いデバイス',
          '証拠なく長期間経過後の申告',
        ],
      },
    ],
  },
  faq: {
    slug: 'faq',
    title: 'よくある質問',
    description:
      '{brand}ヘルプセンター：配送・決済・返品・正規品・安全性に関するよくある質問。',
    sections: [
      {
        heading: '{brand}とは？',
        paragraphs: [
          '正規品の使い捨て電子タバコ・ポッドキット等を扱うオンラインベイプショップです。認証レビューと安心決済に対応しています。',
        ],
      },
      {
        heading: '使い捨て電子タバコは通販できますか？',
        paragraphs: [
          'はい。人気・高評価・国内倉庫在庫を含む使い捨て電子タバコをオンラインで購入できます。',
        ],
      },
      {
        heading: '配送はどのくらいですか？',
        paragraphs: [
          '国内倉庫注文は通常24時間以内に発送し、地域により最短3営業日でお届けします。可能な範囲で控えめな梱包で発送します。',
        ],
      },
      {
        heading: '商品は正規品ですか？',
        paragraphs: [
          'はい。正規ブランド商品を販売しています。商品ページの保証と認証レビューをご確認ください。',
        ],
      },
      {
        heading: '支払い方法は？',
        paragraphs: [
          'オンライン決済と代金引換（対象注文）に対応。オンライン決済で追加割引が表示される場合があります。',
        ],
      },
      {
        heading: '返品はできますか？',
        paragraphs: [
          '破損品は返品・アフターポリシーに基づき対応します。追跡が15日未更新の場合は調査後に返金申請できます。開封済みニコチン製品のお客様都合返品は原則不可です。',
        ],
      },
      {
        heading: '年齢制限はありますか？',
        paragraphs: [
          'はい。ニコチン製品は合法年齢の成人のみ対象です。年齢確認ができない場合、注文をお断り・キャンセルすることがあります。',
        ],
      },
      {
        heading: 'サポートへの連絡方法は？',
        paragraphs: [
          'お問い合わせページまたはサイト内チャットをご利用ください。配送・決済・アフターの際は注文番号をご用意ください。',
        ],
      },
      {
        heading: '安全に関する重要事項',
        paragraphs: [
          'ニコチン製品は依存性があり、合法年齢の成人のみが使用してください。子供・ペットの手の届かない場所に保管し、健康上の懸念がある場合は医師に相談してください。',
        ],
      },
    ],
  },
  about: {
    slug: 'about',
    title: '{brand} について',
    description: '{brand}のオンラインベイプショップについてご紹介します。',
    sections: [
      {
        heading: '当店について',
        paragraphs: [
          '{brand}は正規品の使い捨て電子タバコ・ポッドキット等を扱うオンラインショップです。認証レビュー、安心決済、明確な配送案内を重視しています。',
        ],
      },
      {
        heading: '大切にしていること',
        list: [
          '合法年齢の成人のみを対象',
          'チェックアウト時の価格・条件の透明性',
          'お問い合わせ・チャットによるサポート',
          '破損・配送トラブルのアフター対応',
        ],
      },
    ],
  },
  affiliate: {
    slug: 'affiliate',
    title: 'アフィリエイト・インフルエンサー',
    description: '{brand}のアフィリエイト・インフルエンサープログラムについて。',
    sections: [
      {
        heading: '概要',
        paragraphs: [
          'ニコチン広告が許可される市場で、成人向けに{brand}を紹介いただけるパートナー向けのプログラムです。',
        ],
      },
      {
        heading: 'ルール',
        list: [
          '各国の広告・年齢制限法令を遵守すること',
          '未成年への宣伝を行わないこと',
          '医療効果を謳わないこと',
          '必要な場合は承認クリエイティブと開示表示を使用すること',
        ],
      },
      {
        heading: '応募',
        paragraphs: [
          'プラットフォーム・視聴者の地域・サンプルを添えてサポートまでご連絡ください。',
        ],
      },
    ],
  },
  careers: {
    slug: 'careers',
    title: '採用情報',
    description: '{brand}の採用・応募方法について。',
    sections: [
      {
        heading: '一緒に働く',
        paragraphs: [
          'カスタマーサポート、オペレーション、コンテンツ、エンジニアリングなどの募集を随時行うことがあります。',
        ],
      },
      {
        heading: '応募方法',
        paragraphs: [
          '希望職種と勤務希望地（またはリモート）を添えて、お問い合わせページより履歴書と簡単な自己紹介をお送りください。',
        ],
      },
    ],
  },
  news: {
    slug: 'news',
    title: 'ニュース',
    description: '{brand}の店舗・サービスに関するお知らせ。',
    sections: [
      {
        heading: 'お知らせ',
        paragraphs: [
          '配送・商品・サービスに関する更新はこちらに掲載します。至急のご注文サポートはお問い合わせまたはチャットをご利用ください。',
        ],
      },
    ],
  },
  ip: {
    slug: 'ip',
    title: '知的財産ポリシー',
    description: '{brand}サイト上のブランド・著作物の取り扱いについて。',
    sections: [
      {
        heading: '当社コンテンツ',
        paragraphs: [
          '{brand}のブランド、サイト構成、当社作成の写真・文章は知的財産として保護されます。書面の許可なく複製・再利用しないでください。',
        ],
      },
      {
        heading: 'ブランドパートナー',
        paragraphs: [
          '第三者ブランドの名称・ロゴは各権利者に帰属します。当社は正規品を販売し、これらの商標権を主張しません。',
        ],
      },
      {
        heading: '侵害の報告',
        paragraphs: [
          '権利侵害と思われるコンテンツがある場合は、URL・権利証明・説明を添えてご連絡ください。確認のうえ適切に対応します。',
        ],
      },
    ],
  },
  recall: {
    slug: 'recall',
    title: '製品リコール・安全情報',
    description: '安全性とリコール時の対応について。',
    sections: [
      {
        heading: '安全のために',
        paragraphs: [
          'ニコチン製品は合法年齢の成人のみが使用してください。子供・ペットの手の届かない場所に保管し、商品ページの注意書きに従ってください。',
        ],
      },
      {
        heading: 'リコール',
        paragraphs: [
          '販売商品にリコールが発生した場合、こちらに案内を掲載し、注文記録のあるお客様へ可能な範囲でご連絡します。',
        ],
      },
      {
        heading: '安全上の問題の報告',
        paragraphs: [
          '使用を中止し、注文番号・ロット情報（あれば）・写真を添えてサポートへご連絡ください。緊急時は医療機関へ相談してください。',
        ],
      },
    ],
  },
  prohibited: {
    slug: 'prohibited',
    title: '禁止製品リスト',
    description: '{brand}で取り扱わない・認めない内容について。',
    sections: [
      {
        heading: '禁止事項',
        list: [
          '合法年齢未満への販売',
          '偽ブランド・明らかに違法な商品',
          '配送先で輸入・販売が禁止されている商品',
          '不正決済・詐欺的な注文',
        ],
      },
      {
        heading: 'お客様の責任',
        paragraphs: [
          '居住地でニコチン製品の購入・受取が合法であることの確認はお客様の責任です。ポリシー違反が疑われる注文はキャンセルする場合があります。',
        ],
      },
    ],
  },
  security: {
    slug: 'security',
    title: 'セキュリティセンター',
    description: 'アカウントと決済を安全に保つための案内です。',
    sections: [
      {
        heading: 'アカウント安全',
        list: [
          '強力で他サービスと異なるパスワードを使用する',
          'ログイン情報を他人と共有しない',
          '共用端末ではログアウトする',
          '身に覚えのない注文があればすぐ連絡する',
        ],
      },
      {
        heading: '決済',
        paragraphs: [
          'オンライン決済は信頼できる決済パートナーが処理します。カード番号全文は当社サーバーに保存しません。',
        ],
      },
      {
        heading: 'フィッシング',
        paragraphs: [
          'メールやチャットでカード番号全文やパスワードを尋ねることはありません。不審なリンクは開かず、公式サイトからご連絡ください。',
        ],
      },
    ],
  },
  'buyer-protection': {
    slug: 'buyer-protection',
    title: '{brand} 購入者保護',
    description: '配送トラブル・破損品に関する購入者保護の概要です。',
    sections: [
      {
        heading: '対象',
        list: [
          '到着時破損（証拠あり）',
          '梱包リストに対する欠品',
          '発送後15日間追跡未更新 — 調査後に返金または再送',
        ],
      },
      {
        heading: '申請方法',
        paragraphs: [
          '注文番号と写真を添えてお問い合わせまたはチャットへ。返送指示があるまで返送しないでください。返品・アフターポリシーもご確認ください。',
        ],
      },
    ],
  },
  'health-privacy': {
    slug: 'health-privacy',
    title: '健康データプライバシー',
    description: 'ニコチン製品に関連する健康関連データの取り扱いについて。',
    sections: [
      {
        heading: '適用範囲',
        paragraphs: [
          '本案内はプライバシーポリシーを補足するもので、年齢確認やサポート連絡に含まれる健康関連情報などに適用される場合があります。',
        ],
      },
      {
        heading: '利用目的',
        list: [
          '法令に基づく年齢確認',
          'お客様からのサポート対応',
          '法令・安全上の義務の履行',
          '健康データの第三者への販売は行いません',
        ],
      },
      {
        heading: 'お客様の選択',
        paragraphs: [
          'プライバシーポリシーに従い、法令上の保存義務の範囲でアクセスや削除を請求できます。サポートまでご連絡ください。',
        ],
      },
    ],
  },
  'how-to-order': {
    slug: 'how-to-order',
    title: '注文方法',
    description: '{brand}でのご注文手順の簡単な案内です。',
    sections: [
      {
        heading: '手順',
        list: [
          '商品を閲覧または検索する',
          'フレーバー等を選びカートに入れる',
          'チェックアウトで配送国・住所を確認する',
          'オンライン決済または代金引換（対象時）を選ぶ',
          '注文番号を控えて追跡・サポートに備える',
        ],
      },
      {
        heading: 'お困りの方',
        paragraphs: [
          'チェックアウトや配送のご質問は、ヘルプセンター＆FAQまたはお問い合わせをご利用ください。',
        ],
      },
    ],
  },
};
export const POLICY_DOCS_JA = brandify(POLICY_DOCS_JA_RAW);

export function getPolicyDoc(
  slug: string,
  language: string,
): PolicyDoc | null {
  const key = slug as PolicySlug;
  if (language === 'ja') {
    return POLICY_DOCS_JA[key] ?? null;
  }

  const euDoc = POLICY_DOCS_EU[language]?.[key];
  if (euDoc) return euDoc;

  const base = POLICY_DOCS_EN[key];
  if (!base) return null;

  const titleKey = POLICY_TITLE_KEYS[key];
  if (titleKey && language !== 'en') {
    const localized = translate(language as LanguageCode, titleKey);
    if (localized && localized !== titleKey) {
      return { ...base, title: localized };
    }
  }
  return base;
}
