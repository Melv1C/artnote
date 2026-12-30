import { DragDropContext, Draggable, Droppable, type DropResult } from '@hello-pangea/dnd';
import { GripVertical, Star, StarOff, Upload, X } from 'lucide-react';
import { useState } from 'react';
import { type FileRejection, useDropzone } from 'react-dropzone';
import { toast } from 'sonner';

import { RichTextLineEditor } from '@/components/rich-text/rich-text-line-editor';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { uploadArtworkImage } from '@/features/artworks/actions/artwork-image-mutations';
import {
  attachImages,
  detachImage,
  editAttachment,
  moveAttachment,
  setMainImage,
  type EditorAttachment,
} from '@/features/artworks/lib/image-attachments';
import { plural } from '@/lib/text/plural';
import { cn } from '@/lib/utils';
import {
  IMAGE_FORMAT_NAMES,
  IMAGE_FORMATS,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_MEGABYTES,
  MAX_IMAGES_PER_NOTICE,
} from '@/schemas/image/limits';

const ACCEPTED_FORMATS = Object.fromEntries(
  Object.entries(IMAGE_FORMATS).map(([type, format]) => [type, format.extensions]),
);

const REFUSALS = [
  {
    code: 'file-too-large',
    reason: `Fichier trop lourd (${MAX_IMAGE_MEGABYTES} Mo maximum)`,
  },
  {
    code: 'file-invalid-type',
    reason: `Format non accepté (${IMAGE_FORMAT_NAMES} uniquement)`,
  },
];

function explainRefusals(rejections: FileRejection[]) {
  const lines = REFUSALS.flatMap(({ code, reason }) => {
    const names = rejections
      .filter(({ errors }) => errors.some(error => error.code === code))
      .map(({ file }) => file.name);

    return names.length > 0 ? [`${reason} : ${names.join(', ')}`] : [];
  });

  toast.error(lines.map(line => <p key={line}>{line}</p>));
}

interface ImageUploadProps {
  images: EditorAttachment[];
  /** The images now, for an upload that ends after the writer changed them. */
  getImages: () => EditorAttachment[];
  onChange: (images: EditorAttachment[]) => void;
}

/** A notice's image attachments: upload, order, main image, legend and source of each. */
export function ImageUpload({ images, getImages, onChange }: ImageUploadProps) {
  const [isUploading, setIsUploading] = useState(false);

  const handleFileUpload = async (files: File[]) => {
    if (images.length + files.length > MAX_IMAGES_PER_NOTICE) {
      toast.error(`Maximum ${MAX_IMAGES_PER_NOTICE} images autorisées`);

      return;
    }

    setIsUploading(true);

    const results = await Promise.allSettled(
      files.map(async file => {
        const formData = new FormData();

        formData.append('file', file);

        return uploadArtworkImage({ data: formData });
      }),
    );

    setIsUploading(false);

    const uploaded = results.flatMap(result =>
      result.status === 'fulfilled' ? [result.value] : [],
    );

    const failed = results.flatMap(result =>
      result.status === 'rejected' ? [result.reason as unknown] : [],
    );

    if (uploaded.length > 0) {
      onChange(attachImages(getImages(), uploaded));

      toast.success(plural(uploaded.length, 'image téléchargée', 'images téléchargées'));
    }

    if (failed.length > 0) {
      console.error('Image upload failed:', failed);

      toast.error(`Erreur lors du téléchargement de ${plural(failed.length, 'image')}`);
    }
  };

  // WARNING: the last toast covers the others, so explain the refusals after the upload's own toast
  const handleDrop = async (files: File[], rejections: FileRejection[]) => {
    if (files.length > 0) {
      await handleFileUpload(files);
    }

    if (rejections.length > 0) {
      explainRefusals(rejections);
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop: (files, rejections) => {
      void handleDrop(files, rejections);
    },
    accept: ACCEPTED_FORMATS,
    maxSize: MAX_IMAGE_BYTES,
    disabled: isUploading,
  });

  const handleDragEnd = (result: DropResult) => {
    if (!result.destination) {
      return;
    }

    onChange(moveAttachment(images, result.source.index, result.destination.index));
  };

  return (
    <div className="space-y-4">
      <div
        {...getRootProps()}
        className={cn(
          'cursor-pointer rounded-lg border-2 border-dashed p-6 text-center transition-colors',
          isDragActive ? 'border-primary bg-primary/5' : 'border-muted-foreground/25',
          isUploading ? 'cursor-not-allowed opacity-50' : 'hover:border-primary hover:bg-primary/5',
        )}
      >
        <input {...getInputProps()} />
        <Upload className="mx-auto mb-4 size-12 text-muted-foreground" />
        <div className="space-y-2">
          <p className="text-sm font-medium">
            {isDragActive ? 'Déposez les images ici' : 'Glissez-déposez vos images ici'}
          </p>
          <p className="text-xs text-muted-foreground">
            ou <span className="text-primary">cliquez pour parcourir</span>
          </p>
          <p className="text-xs text-muted-foreground">
            {IMAGE_FORMAT_NAMES} jusqu’à {MAX_IMAGE_MEGABYTES} Mo ({images.length}/
            {MAX_IMAGES_PER_NOTICE})
          </p>
        </div>
      </div>

      {images.length > 0 && (
        <DragDropContext onDragEnd={handleDragEnd}>
          <Droppable droppableId="images">
            {provided => (
              <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-3">
                {images.map((attachment, index) => (
                  <Draggable
                    key={attachment.imageId}
                    draggableId={attachment.imageId}
                    index={index}
                  >
                    {(draggable, snapshot) => (
                      <Card
                        ref={draggable.innerRef}
                        {...draggable.draggableProps}
                        data-dragging={snapshot.isDragging}
                        data-selected={attachment.isMain}
                      >
                        <CardContent className="space-y-3 p-4">
                          <div className="flex items-center gap-4">
                            <div
                              {...draggable.dragHandleProps}
                              aria-label={`Déplacer l’image ${index + 1}`}
                              className="cursor-grab"
                            >
                              <GripVertical className="size-5 text-muted-foreground" />
                            </div>

                            <div className="relative size-16 overflow-hidden rounded-md bg-muted">
                              <img
                                src={attachment.image.url}
                                alt={attachment.image.alt || 'Image'}
                                className="absolute inset-0 size-full object-cover"
                                loading="lazy"
                                decoding="async"
                              />
                            </div>

                            <div className="flex-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => onChange(setMainImage(images, attachment.imageId))}
                                className="h-8 px-2"
                              >
                                {attachment.isMain ? (
                                  <Star className="size-4 fill-star text-star" />
                                ) : (
                                  <StarOff className="size-4" />
                                )}
                                <span className="ml-1 text-xs">
                                  {attachment.isMain ? 'Principale' : 'Définir comme principale'}
                                </span>
                              </Button>
                            </div>

                            <Button
                              type="button"
                              variant="ghost-destructive"
                              size="sm"
                              onClick={() => onChange(detachImage(images, attachment.imageId))}
                              className="size-8 p-0"
                              aria-label={`Retirer l’image ${index + 1}`}
                            >
                              <X className="size-4" />
                            </Button>
                          </div>

                          <div className="space-y-1.5">
                            <p className="text-xs font-medium" aria-hidden>
                              Légende
                            </p>
                            <RichTextLineEditor
                              label={`Légende de l’image ${index + 1}`}
                              value={attachment.legend}
                              onChange={value =>
                                onChange(
                                  editAttachment(images, attachment.imageId, {
                                    field: 'legend',
                                    text: value,
                                  }),
                                )
                              }
                              placeholder="Ajouter une légende (optionnel)"
                            />
                          </div>
                          <div className="space-y-1.5">
                            <p className="text-xs font-medium" aria-hidden>
                              Source
                            </p>
                            <RichTextLineEditor
                              label={`Source de l’image ${index + 1}`}
                              value={attachment.source}
                              onChange={value =>
                                onChange(
                                  editAttachment(images, attachment.imageId, {
                                    field: 'source',
                                    text: value,
                                  }),
                                )
                              }
                              placeholder="Ajouter une source (optionnel)"
                            />
                          </div>
                          <p className="text-xs text-muted-foreground">
                            Sélectionnez des mots pour les mettre en italique ou en gras, ou pour en
                            faire un lien.
                          </p>
                        </CardContent>
                      </Card>
                    )}
                  </Draggable>
                ))}
                {provided.placeholder}
              </div>
            )}
          </Droppable>
        </DragDropContext>
      )}
    </div>
  );
}
