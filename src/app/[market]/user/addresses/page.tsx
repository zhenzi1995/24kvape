import { AccountLoginGate } from '@/components/account/AccountLoginGate';
import { AddressesPanel } from '@/components/account/AddressesPanel';

export default function UserAddressesPage() {
  return (
    <AccountLoginGate>
      <AddressesPanel />
    </AccountLoginGate>
  );
}
