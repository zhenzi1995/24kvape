export type PolicySlug =
  | 'privacy'
  | 'terms'
  | 'returns'
  | 'shipping'
  | 'payment'
  | 'after-sales'
  | 'faq'
  | 'about'
  | 'affiliate'
  | 'careers'
  | 'news'
  | 'ip'
  | 'recall'
  | 'prohibited'
  | 'security'
  | 'buyer-protection'
  | 'health-privacy'
  | 'how-to-order';

export interface PolicySection {
  heading: string;
  paragraphs?: string[];
  list?: string[];
}

export interface PolicyDoc {
  slug: PolicySlug;
  title: string;
  description: string;
  sections: PolicySection[];
}
