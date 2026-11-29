import { useNavigate } from 'react-router';
import { MessageScreen } from '@/components/MessageScreen';
import { Button } from '@/components/ui/Button';
import { landingCopy } from './copy';

export function NotFoundPage() {
  const navigate = useNavigate();
  return (
    <MessageScreen
      icon="compass"
      tone="neutral"
      title={landingCopy.notFound.title}
      body={landingCopy.notFound.body}
      actions={
        <Button size="lg" onClick={() => void navigate('/')}>
          {landingCopy.notFound.home}
        </Button>
      }
    />
  );
}
