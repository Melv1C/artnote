import { useCallback, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { type Confirm, type ConfirmOptions, ConfirmContext } from '@/components/use-confirm';

/**
 * In-page confirmation, in place of the browser's `confirm()`: styled, French, keyboard and screen
 * reader friendly. `useConfirm()` returns a function that resolves to the choice.
 */
export function ConfirmProvider({ children }: { children: React.ReactNode }) {
  const [options, setOptions] = useState<ConfirmOptions | null>(null);
  const [open, setOpen] = useState(false);
  const resolver = useRef<(value: boolean) => void>(null);

  const confirm = useCallback<Confirm>(async next => {
    resolver.current?.(false);

    setOptions(next);

    setOpen(true);

    // oxlint-disable-next-line promise/avoid-new -- Promise.withResolvers needs Safari 17.4, above the build target
    return new Promise<boolean>(resolve => {
      resolver.current = resolve;
    });
  }, []);

  const settle = (value: boolean) => {
    resolver.current?.(value);

    resolver.current = null;

    setOpen(false);
  };

  return (
    <ConfirmContext value={confirm}>
      {children}
      <Dialog
        open={open}
        onOpenChange={next => {
          if (!next) {
            settle(false);
          }
        }}
      >
        <DialogContent
          sheetOnMobile
          showCloseButton={false}
          role="alertdialog"
          className="sm:max-w-md"
        >
          {options && (
            <>
              <DialogHeader>
                <DialogTitle size="sm">{options.title}</DialogTitle>
                <DialogDescription>{options.description}</DialogDescription>
              </DialogHeader>
              <DialogFooter className="gap-2">
                <Button
                  // WARNING: a destructive action never has focus first: Enter must not delete
                  variant="outline"
                  onClick={() => settle(false)}
                  // oxlint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus={options.destructive}
                >
                  Annuler
                </Button>
                <Button
                  variant={options.destructive === true ? 'destructive' : 'default'}
                  onClick={() => settle(true)}
                  // oxlint-disable-next-line jsx-a11y/no-autofocus
                  autoFocus={options.destructive !== true}
                >
                  {options.confirmLabel}
                </Button>
              </DialogFooter>
            </>
          )}
        </DialogContent>
      </Dialog>
    </ConfirmContext>
  );
}
