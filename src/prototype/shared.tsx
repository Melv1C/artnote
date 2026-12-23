/** PROTOTYPE, throwaway: small pieces with no layout of their own, shared by the variants. */
import { Link } from '@tanstack/react-router';
import { useState, type ComponentProps, type CSSProperties, type ReactNode } from 'react';

import { ImageViewer } from '@/components/image-viewer/image-viewer';
import { NoticeTextViewer } from '@/components/notice-text/notice-text-viewer';
import { ModeToggle } from '@/components/theme/theme-toggle';
import { AuthButton } from '@/features/auth/components/auth-button';
import { AuthDialog } from '@/features/auth/components/auth-dialog';
import { galleryOrder } from '@/features/artworks/lib/artwork-display';
import { noticeParams } from '@/features/artworks/lib/notice-slug';
import type { PaintingDetail } from '@/features/artworks/lib/painting-detail';
import { NotificationsBell } from '@/features/notifications/components/notifications';
import { cn } from '@/lib/utils';
import type { PublicArtworkDetail } from '@/schemas/artwork/artwork';

import type { Notice } from './notices';

export interface NoticePageProps {
  artwork: PublicArtworkDetail;
  saveButton: ReactNode;
}

export interface ListPageProps {
  notices: Notice[];
}

/** Bell, theme and account: the header controls the app already has. */
export function AccountControls({ theme = true }: { theme?: boolean }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex items-center gap-1">
      <NotificationsBell />
      {theme && <ModeToggle />}
      <AuthButton onSignInClick={() => setOpen(true)} />
      <AuthDialog open={open} onOpenChange={setOpen} />
    </div>
  );
}

export function NoticeLink({
  notice,
  ...props
}: { notice: Notice } & Omit<ComponentProps<'a'>, 'href'>) {
  return <Link to="/artworks/$artworkId/$slug" params={noticeParams(notice.artwork)} {...props} />;
}

export function Picture({
  notice,
  className,
  style,
  eager,
  alt = '',
}: {
  notice: Notice;
  className?: string;
  style?: CSSProperties;
  eager?: boolean;
  alt?: string;
}) {
  return notice.image ? (
    <img
      src={notice.image.url}
      alt={alt}
      width={notice.image.width ?? undefined}
      height={notice.image.height ?? undefined}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      style={style}
      className={className}
    />
  ) : (
    <span className={cn('block bg-black/10', className)} />
  );
}

/** The full-screen viewer and the notice's text wired to it. */
export function useViewer(artwork: PublicArtworkDetail) {
  const images = galleryOrder(artwork.images);
  const [viewer, setViewer] = useState<{ open: boolean; index: number; detail?: PaintingDetail }>({
    open: false,
    index: 0,
  });

  return {
    images,
    openImage: (index = 0) => setViewer({ open: true, index }),
    viewer: (
      <ImageViewer
        title={artwork.title}
        images={images.map(({ image }) => image)}
        open={viewer.open}
        startIndex={viewer.index}
        detail={viewer.detail}
        onOpenChange={open => setViewer(v => ({ ...v, open }))}
      />
    ),
    text: (className?: string) =>
      artwork.notice && (
        <NoticeTextViewer
          content={artwork.notice}
          terms={artwork.terms}
          imageIds={images.map(({ imageId }) => imageId)}
          onOpenDetail={detail =>
            setViewer({
              open: true,
              index: images.findIndex(({ imageId }) => imageId === detail.imageId),
              detail,
            })
          }
          className={className}
        />
      ),
  };
}

export function Empty() {
  return (
    <p className="py-24 text-center text-lg">
      Aucune notice ne correspond. Cherchez un artiste, une œuvre ou un musée.
    </p>
  );
}
