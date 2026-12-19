import { DragDropContext, Draggable, Droppable } from '@hello-pangea/dnd';
import { ChevronDown, GripVertical, Plus, X } from 'lucide-react';
import { useState } from 'react';
import { useFieldArray, useFormContext, useWatch } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import type { ExhibitionEditorValues } from '@/schemas/exhibition/form';

import { ItemFields } from './item-fields';

/** The exhibition's items: add, edit, remove, and drag them into order. */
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
      <Button
        type="button"
        variant="outline"
        onClick={() =>
          append({
            id: crypto.randomUUID(),
            title: '',
            text: null,
            legend: null,
            source: null,
            image: null,
            artwork: null,
            place: null,
            artists: [],
          })
        }
      >
        <Plus />
        Ajouter une œuvre
      </Button>
    </section>
  );
}

function ItemCard({ id, index, onRemove }: { id: string; index: number; onRemove: () => void }) {
  const { control, formState } = useFormContext<ExhibitionEditorValues>();
  const title = useWatch({ control, name: `items.${index}.title` });
  const [open, setOpen] = useState(title === '');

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
            <fieldset aria-label={`Œuvre ${index + 1}`} className="min-w-0 space-y-4">
              <div className="flex items-center gap-2">
                <div
                  {...draggable.dragHandleProps}
                  aria-label={`Déplacer l’œuvre ${index + 1}`}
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
                  <span className="truncate">{title || 'Nouvelle œuvre'}</span>
                  <ChevronDown className={cn('size-4 shrink-0', open && 'rotate-180')} />
                </button>
                <Button
                  type="button"
                  variant="ghost-destructive"
                  size="sm"
                  onClick={onRemove}
                  aria-label={`Supprimer l’œuvre ${index + 1}`}
                >
                  <X />
                </Button>
              </div>
              {open && <ItemFields index={index} />}
            </fieldset>
          </CardContent>
        </Card>
      )}
    </Draggable>
  );
}
