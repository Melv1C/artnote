import { Upload, X } from 'lucide-react';
import { type ChangeEvent, useRef, useState } from 'react';

import { Button } from '@/components/ui/button';
import { uploadArtworkImage } from '@/features/artworks/actions/artwork-image-mutations';
import { runMutation } from '@/lib/run-mutation';
import type { Image } from '@/schemas/image/image';
import { IMAGE_FORMAT_NAMES, IMAGE_FORMATS, MAX_IMAGE_MEGABYTES } from '@/schemas/image/limits';

/** An item's image or the exhibition's cover: upload one, replace it, or remove it. */
export function ImageField({
  image,
  removeLabel,
  onChange,
}: {
  image: Image | null;
  removeLabel: string;
  onChange: (image: Image | null) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    const formData = new FormData();

    formData.append('file', file);

    setIsUploading(true);

    await runMutation(async () => onChange(await uploadArtworkImage({ data: formData })), {
      failure: 'L’image n’a pas pu être téléchargée.',
    });

    setIsUploading(false);

    input.value = '';
  };

  return (
    <div className="flex flex-wrap items-center gap-4">
      {image && <img src={image.url} alt="" className="max-h-32 max-w-full rounded-md" />}
      <input
        type="file"
        accept={Object.keys(IMAGE_FORMATS).join(',')}
        ref={inputRef}
        onChange={event => {
          void handleFileChange(event);
        }}
        className="hidden"
      />
      <div className="space-y-1.5">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => inputRef.current?.click()}
          disabled={isUploading}
        >
          <Upload />
          {image ? 'Remplacer l’image' : 'Choisir une image'}
        </Button>
        {image && (
          <Button
            type="button"
            variant="ghost-destructive"
            size="sm"
            onClick={() => onChange(null)}
            disabled={isUploading}
          >
            <X />
            {removeLabel}
          </Button>
        )}
        <p className="text-xs text-muted-foreground">
          {IMAGE_FORMAT_NAMES} jusqu’à {MAX_IMAGE_MEGABYTES} Mo
        </p>
      </div>
    </div>
  );
}
