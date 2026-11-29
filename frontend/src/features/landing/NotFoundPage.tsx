import { useNavigate } from 'react-router';
import { MessageScreen } from '@/components/MessageScreen';
import { Button } from '@/components/ui/Button';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <MessageScreen
      icon="compass"
      tone="neutral"
      title="ページが見つかりません"
      body="URLが正しいか確認してください。"
      actions={
        <Button size="lg" onClick={() => void navigate('/')}>
          トップへもどる
        </Button>
      }
    />
  );
}
