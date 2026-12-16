import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { formatDuration } from '@/lib/text/plural';
import { BanUserSchema, SUSPENSION_SECONDS } from '@/schemas/user/admin-inputs';
import { useId } from 'react';

/** Asks for the reason of a suspension, which the writer may leave empty, then suspends. */
export function BanDialog({
  userName,
  open,
  onOpenChange,
  onBan,
}: {
  userName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onBan: (reason: string | undefined) => Promise<unknown>;
}) {
  const reasonId = useId();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent sheetOnMobile className="sm:max-w-md">
        <form
          className="space-y-4"
          onSubmit={event => {
            event.preventDefault();

            const reason = new FormData(event.currentTarget).get('reason');

            onOpenChange(false);

            void onBan(typeof reason === 'string' && reason.trim() ? reason.trim() : undefined);
          }}
        >
          <DialogHeader>
            <DialogTitle className="text-xl">Suspendre {userName} ?</DialogTitle>
            <DialogDescription>
              Le compte ne pourra plus se connecter pendant{' '}
              {formatDuration(SUSPENSION_SECONDS * 1000)}.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor={reasonId}>Raison (optionnel)</Label>
            <Textarea
              id={reasonId}
              name="reason"
              rows={3}
              maxLength={BanUserSchema.shape.banReason.unwrap().maxLength ?? undefined}
            />
          </div>
          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Annuler
            </Button>
            <Button type="submit" variant="destructive">
              Suspendre
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
