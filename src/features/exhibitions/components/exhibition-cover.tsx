import { Painting } from '@/components/painting';
import { exhibitionCover } from '@/features/exhibitions/lib/exhibition-cover';
import { cn } from '@/lib/utils';

/** An exhibition's cover, beside its title. Nothing when it has no custom cover and no item image. */
export function ExhibitionCover({
  exhibition,
}: {
  exhibition: Parameters<typeof exhibitionCover>[0];
}) {
  const images = exhibitionCover(exhibition);

  if (images.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        'grid aspect-4/3 auto-rows-fr gap-4 overflow-hidden rounded-2xl bg-wall p-5 sm:p-8',
        images.length > 1 && 'grid-cols-2',
      )}
    >
      {images.map((image, index) => (
        <Painting
          key={image.id}
          image={image}
          title=""
          decorative
          className={cn(
            'overflow-visible bg-transparent',
            images.length === 3 && index === 2 && 'col-span-2',
          )}
        />
      ))}
    </div>
  );
}
