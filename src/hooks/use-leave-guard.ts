import { useBlocker } from '@tanstack/react-router';
import { useRef } from 'react';

import { useConfirm } from '@/components/use-confirm';

/**
 * Ask before leaving a form with unsaved changes. Set the returned ref to true once they are saved,
 * so that the page can leave without asking.
 */
export function useLeaveGuard(isDirty: boolean, description: string) {
  const confirm = useConfirm();
  const saved = useRef(false);

  useBlocker({
    shouldBlockFn: async () => {
      if (saved.current || !isDirty) {
        return false;
      }

      const leave = await confirm({
        title: 'Quitter sans enregistrer ?',
        description,
        confirmLabel: 'Quitter sans enregistrer',
        destructive: true,
      });

      return !leave;
    },
    enableBeforeUnload: () => !saved.current && isDirty,
  });

  return saved;
}
