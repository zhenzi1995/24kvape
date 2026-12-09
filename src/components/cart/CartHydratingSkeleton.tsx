'use client';

/** 购物车骨架：独立文件，避免 loading 拉起 CartView 的 dynamic 模块 */
export function CartHydratingSkeleton() {
  return (
    <div className="cart-page cart-page--hydrating" aria-busy="true">
      <div className="cart-sk-head" />
      <div className="cart-layout">
        <div className="cart-main">
          <div className="cart-sk-item" />
          <div className="cart-sk-item" />
        </div>
        <aside className="cart-summary">
          <div className="cart-summary-card cart-sk-summary" />
        </aside>
      </div>
    </div>
  );
}
