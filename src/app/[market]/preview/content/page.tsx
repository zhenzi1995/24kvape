import type { Metadata } from 'next';
import { ContentSections } from '@/components/product/ProductContentSections';
import { fetchServerPreviewSection } from '@/lib/content/sections-server';

interface PageProps {
  searchParams: Promise<{ token?: string }>;
}

export async function generateMetadata(): Promise<Metadata> {
  return {
    title: 'Content preview',
    robots: { index: false, follow: false, googleBot: { index: false, follow: false } },
  };
}

export default async function ContentPreviewPage({ searchParams }: PageProps) {
  const { token } = await searchParams;
  const sections = await fetchServerPreviewSection(token);
  return (
    <main className="trust-page">
      <div className="trust-hero">
        <p className="trust-eyebrow">Preview</p>
        <h1>Content preview</h1>
        <p>This preview is private and is not indexed by search engines.</p>
      </div>
      {token ? <ContentSections scope="product" previewToken={token} initialSections={sections} /> : <p>缺少预览 token。</p>}
    </main>
  );
}
