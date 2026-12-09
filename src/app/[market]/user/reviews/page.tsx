import { AccountLoginGate } from '@/components/account/AccountLoginGate';
import { ReviewsPanel } from '@/components/account/ReviewsPanel';

export default function UserReviewsPage() {
  return (
    <AccountLoginGate>
      <ReviewsPanel />
    </AccountLoginGate>
  );
}
