import { EmptyState } from '@/ui/components/EmptyState';

type LoadErrorStateProps = {
  title: string;
  body: string;
  onRetry: () => void;
};

/**
 * Shared load-failure card — same EmptyState chrome, always “Try again”.
 * Use wherever a screen can reload. Do not fork muted text / Retry buttons.
 */
export function LoadErrorState({ title, body, onRetry }: LoadErrorStateProps) {
  return (
    <EmptyState
      icon="alert-circle-outline"
      title={title}
      body={body}
      actionLabel="Try again"
      onAction={onRetry}
    />
  );
}
