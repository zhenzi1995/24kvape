import '@/styles/detail.css';

/** 仅负责加载详情页样式（loading 骨架也依赖），头尾由 [market]/layout 常驻 */
export default function ProductSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
