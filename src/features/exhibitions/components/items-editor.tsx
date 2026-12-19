import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { ChevronDown, GripVertical, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { textExcerpt } from '@/lib/text/text-excerpt';
import { cn } from '@/lib/utils';
import type { ExhibitionEditorValues } from '@/schemas/exhibition/form';

import { PaintingFields, TextItemField } from './item-fields';

const newItem = (title: string | null) => ({
  id: crypto.randomUUID(),
  title,
  text: null,
  legend: null,
  source: null,
  image: null,
  place: null,
  artists: [],
});

/** The exhibition's paintings and texts: add, edit, remove, and drag them into order. */
export function ItemsEditor() {
  const { control } = useFormContext<ExhibitionEditorValues>();

  const { fields, append, remove, move } = useFieldArray({
    control,
    name: 'items',
    keyName: 'key',
  });

  return (
    <section aria-labelledby="items-heading" className="space-y-3">
      <h2 id="items-heading" className="text-sm font-medium">
        Œuvres
      </h2>
      <DragDropContext
        onDragEnd={({ source, destination }) => {
          if (destination) {
            move(source.index, destination.index);
          }
        }}
      >
        <Droppable droppableId="items">
          {provided => (
            <div {...provided.droppableProps} ref={provided.innerRef}>
              {fields.map((item, index) => (
                <ItemCard key={item.id} id={item.id} index={index} onRemove={() => remove(index)} />
              ))}
              {provided.placeholder}
            </div>
          )}
        </Droppable>
      </DragDropContext>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={() => append(newItem(''))}>
          <Plus />
          Ajouter une œuvre
        </Button>
        <Button type="button" variant="outline" onClick={() => append(newItem(null))}>
          <Plus />
          Ajouter un texte
        </Button>
      </div>
    </section>
  );
}

function ItemCard({ id, index, onRemove }: { id: string; index: number; onRemove: () => void }) {
  const { control, formState } = useFormContext<ExhibitionEditorValues>();
  const title = useWatch({ control, name: `items.${index}.title` });
  const text = useWatch({ control, name: `items.${index}.text` });
  const [open, setOpen] = useState(!(title ?? text));
  const isText = title === null;
  const name = `${isText ? 'le texte' : 'l’œuvre'} ${index + 1}`;

  if (!open && formState.errors.items?.[index]) {
    setOpen(true);
  }

  return (
    <Draggable draggableId={id} index={index}>
      {(draggable, snapshot) => (
        <Card
          ref={draggable.innerRef}
          {...draggable.draggableProps}
          data-dragging={snapshot.isDragging}
          className="mb-3 py-3"
        >
          <CardContent className="px-4">
            <fieldset
              aria-label={`${isText ? 'Texte' : 'Œuvre'} ${index + 1}`}
              className="min-w-0 space-y-4"
            >
              <div className="flex items-center gap-2">
                <div
                  {...draggable.dragHandleProps}
                  aria-label={`Déplacer ${name}`}
                  className="cursor-grab"
                >
                  <GripVertical className="size-5 text-muted-foreground" />
                </div>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpen(!open)}
                  className="flex min-w-0 flex-1 items-center justify-between gap-2 text-left font-medium"
                >
                  <span className="truncate">
                    {isText
                      ? ['Texte', textExcerpt(text)].filter(Boolean).join(' : ')
                      : title || 'Nouvelle œuvre'}
                  </span>
                  <ChevronDown className={cn('size-4 shrink-0', open && 'rotate-180')} />
                </button>
                <Button
                  type="button"
                  variant="ghost-destructive"
                  size="sm"
                  onClick={onRemove}
                  aria-label={`Supprimer ${name}`}
                >
                  <X />
                </Button>
              </div>
              {open &&
                (isText ? <TextItemField index={index} /> : <PaintingFields index={index} />)}
            </fieldset>
          </CardContent>
        </Card>
      )}
    </Draggable>
  );
}
