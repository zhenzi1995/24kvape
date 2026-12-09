type T = (key: string, params?: Record<string, string | number>) => string;

export function getPdpFaq(t: T) {
  return [
    { q: t('pdp.faq.q1'), a: t('pdp.faq.a1'), open: true },
    { q: t('pdp.faq.q2'), a: t('pdp.faq.a2') },
    { q: t('pdp.faq.q3'), a: t('pdp.faq.a3') },
    { q: t('pdp.faq.q4'), a: t('pdp.faq.a4') },
  ];
}
