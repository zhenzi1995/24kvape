import { AccountLoginGate } from '@/components/account/AccountLoginGate';
import { OrdersPanel } from '@/components/account/OrdersPanel';

export default function UserOrdersPage() {
  return (
    <AccountLoginGate>
      <OrdersPanel />
    </AccountLoginGate>
  );
}
