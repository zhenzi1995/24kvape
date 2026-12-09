import { AccountLoginGate } from '@/components/account/AccountLoginGate';
import { SettingsPanel } from '@/components/account/SettingsPanel';

export default function UserSettingsPage() {
  return (
    <AccountLoginGate>
      <SettingsPanel />
    </AccountLoginGate>
  );
}
