import { ChevronsUpDown, X } from 'lucide-react';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { FormControl, FormItem, FormLabel } from '@/components/ui/form';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useNoticeOptions } from '@/features/artworks/hooks/use-notice-options';
import { artistNames } from '@/features/artworks/lib/artwork-display';
import { useDebounce } from '@/hooks/use-debounce';
import type { ItemNotice } from '@/schemas/exhibition/item';

interface NoticeFieldProps {
  notice: ItemNotice | null;
  onChange: (notice: ItemNotice | null) => void;
}

/** The notice an item links to: pick one of the published notices, or remove the link. */
export function NoticeField({ notice, onChange }: NoticeFieldProps) {
  const label = notice?.title ?? 'Choisir une notice…';
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { data: notices = [], isLoading } = useNoticeOptions(useDebounce(search));

  return (
    <FormItem>
      <FormLabel>Notice liée</FormLabel>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <FormControl>
            <Button
              type="button"
              variant="field"
              className="w-full justify-between"
              aria-label={`Notice liée : ${label}`}
            >
              <span className="truncate">{label}</span>
              <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
            </Button>
          </FormControl>
        </PopoverTrigger>
        <PopoverContent className="w-(--radix-popover-trigger-width) min-w-72 p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Rechercher une notice…"
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              <CommandEmpty>{isLoading ? 'Chargement…' : 'Aucune notice trouvée.'}</CommandEmpty>
              <CommandGroup>
                {notices.map(({ id, title, artists }) => (
                  <CommandItem
                    key={id}
                    value={id}
                    onSelect={() => {
                      onChange({ id, title });

                      setOpen(false);
                    }}
                  >
                    <div className="flex flex-col">
                      <span className="font-medium">{title}</span>
                      <span className="text-sm text-muted-foreground">{artistNames(artists)}</span>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      {notice && (
        <Button
          type="button"
          variant="ghost-destructive"
          size="sm"
          className="justify-self-start"
          onClick={() => onChange(null)}
        >
          <X />
          Retirer la notice
        </Button>
      )}
    </FormItem>
  );
}
