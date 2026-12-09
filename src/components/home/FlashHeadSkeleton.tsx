/** 盲盒区标题骨架：橙底上用半透明白条，勿用灰条（会缩成一根竖线） */
export function FlashHeadSkeleton() {
  return (
    <div className="flash-head flash-head--skeleton" aria-hidden="true">
      <span className="flash-skel-bolt" />
      <span className="flash-skel-title" />
      <span className="flash-skel-sub" />
      <span className="flash-skel-arrow" />
    </div>
  );
}
