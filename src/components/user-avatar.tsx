import type { VariantProps } from 'class-variance-authority';

import { Avatar, AvatarFallback, AvatarImage, type avatarVariants } from '@/components/ui/avatar';
import { initials } from '@/lib/text/initials';

/** A person's picture, or their initials without one. */
export function UserAvatar({
  user,
  src,
  className,
  ...variants
}: VariantProps<typeof avatarVariants> & {
  user: { name: string; image?: string | null };
  /** Shown instead of the saved picture, such as a new one before it is uploaded */
  src?: string | null;
  className?: string;
}) {
  return (
    <Avatar {...variants} className={className}>
      <AvatarImage src={(src ?? user.image) || undefined} alt="" />
      <AvatarFallback>{initials(user.name)}</AvatarFallback>
    </Avatar>
  );
}
