import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useHasNewNotices, useIsNewNotice } from '../hooks/use-new-notices';

/** A dot on the "Notices" section while a notice is new to the reader; its parent is `relative`. */
export function NewNoticesDot({ className }: { className?: string }) {
  if (!useHasNewNotices()) return null;
  return (
    <>
      <span
        aria-hidden="true"
        className={cn('absolute size-2 rounded-full bg-primary ring-2 ring-background', className)}
      />
      <span className="sr-only">(nouvelles notices)</span>
    </>
  );
}

/** « Nouveau » on a notice new to the reader. */
export function NewNoticeTag({ notice }: { notice: { id: string; publishedAt: Date | null } }) {
  if (!useIsNewNotice(notice)) return null;
  return <Badge>Nouveau</Badge>;
}
