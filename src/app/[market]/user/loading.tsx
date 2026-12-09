import '@/styles/common.css';
import '@/styles/account.css';

/** 个人中心路由切换占位（嵌在 AccountShell 的 account-main 内） */
export default function UserLoading() {
  return (
    <div className="route-loading account-loading" aria-busy="true" aria-label="Loading">
      <div className="route-loading-bar" />
      <div className="route-loading-body">
        <div className="route-loading-line route-loading-line-lg" />
        <div className="route-loading-line" />
        <div className="route-loading-block" />
        <div className="route-loading-line" />
        <div className="route-loading-line route-loading-line-sm" />
      </div>
    </div>
  );
}
