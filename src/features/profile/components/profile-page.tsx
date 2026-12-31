import { zodResolver } from '@hookform/resolvers/zod';
import { Link as LinkIcon, Save, User as UserIcon } from 'lucide-react';
import { useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';

import { FullPageMessage } from '@/components/full-page-message';
import { RichTextEditor } from '@/components/rich-text/rich-text-editor';
import { RichTextViewer } from '@/components/rich-text/rich-text-viewer';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/features/auth/hooks/use-auth';
import { updateProfile } from '@/features/profile/actions/profile-mutations';
import { useBiography } from '@/features/profile/hooks/use-biography';
import { runMutation } from '@/lib/run-mutation';
import {
  CvLinkSchema,
  UserProfileFormSchema,
  type UserProfileForm,
} from '@/schemas/user/profile-form';
import type { User } from '@/schemas/user/user';

import { ProfileSummary } from './profile-summary';

const profileValues = (user: User) => ({
  name: user.name,
  bio: user.bio ?? '',
  cv: user.cv ?? '',
});

function Biography({ user }: { user: User }) {
  const { data: biography, isPending, isError } = useBiography(user);

  if (isPending) {
    return <Skeleton className="h-20 w-full" />;
  }

  return isError ? (
    <p>La biographie n’a pas pu être chargée.</p>
  ) : (
    <RichTextViewer content={biography} />
  );
}

export function ProfilePage() {
  const { user, isLoading: isAuthLoading, refetch, canViewDashboard } = useAuth();
  const [isEditing, setIsEditing] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    control,
    reset,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<UserProfileForm>({
    resolver: zodResolver(UserProfileFormSchema),
    values: user ? profileValues(user) : undefined,
  });

  const bio = useWatch({ control, name: 'bio' });

  const onSubmit = async (data: UserProfileForm) => {
    const saved = await runMutation(
      async () => {
        await updateProfile({ data });

        await refetch();
      },
      { success: 'Profil mis à jour !', failure: 'Erreur lors de la mise à jour du profil' },
    );

    if (saved) {
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    reset();

    setIsEditing(false);
  };

  if (isAuthLoading) {
    return (
      <div className="flex min-h-page items-center justify-center" aria-busy="true">
        <div className="text-center">
          <p className="text-muted-foreground">Chargement du profil…</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <FullPageMessage title="Connectez-vous">
        Votre profil s’affiche une fois connecté, avec le bouton « Se connecter » en haut de la
        page.
      </FullPageMessage>
    );
  }

  return (
    <div>
      <div className="mx-auto max-w-4xl px-4 pt-6 pb-10 sm:px-6 md:pt-12 lg:px-8">
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-serif text-4xl font-medium tracking-tight">Mon profil</h1>
              <p className="mt-2 text-muted-foreground">
                Gérez vos informations personnelles et votre profil public
              </p>
            </div>
          </div>
        </div>

        <div
          className={
            canViewDashboard
              ? 'grid grid-cols-1 gap-8 lg:grid-cols-3'
              : 'flex min-h-page items-center justify-center'
          }
        >
          <ProfileSummary user={user} showStats={canViewDashboard} />

          {canViewDashboard && (
            <div className="lg:col-span-2">
              <form
                onSubmit={event => {
                  void handleSubmit(onSubmit)(event);
                }}
              >
                <Card>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle>Informations personnelles</CardTitle>
                        <CardDescription>
                          Ces informations seront visibles sur votre profil public
                        </CardDescription>
                      </div>
                      {isEditing ? (
                        <div className="flex space-x-2">
                          <Button type="button" variant="outline" onClick={handleCancel}>
                            Annuler
                          </Button>
                          <Button type="submit" disabled={isSubmitting || !isDirty}>
                            <Save className="mr-2 size-4" />
                            {isSubmitting ? 'Enregistrement…' : 'Enregistrer'}
                          </Button>
                        </div>
                      ) : (
                        <Button type="button" onClick={() => setIsEditing(true)}>
                          <UserIcon className="mr-2 size-4" />
                          Modifier le profil
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="name">Nom complet</Label>
                      {isEditing ? (
                        <div>
                          <Input id="name" {...register('name')} placeholder="Votre nom complet" />
                          {errors.name && (
                            <p className="mt-1 text-sm text-destructive">{errors.name.message}</p>
                          )}
                        </div>
                      ) : (
                        <div className="rounded-md border bg-muted/50 px-3 py-2">{user.name}</div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="email">Adresse email</Label>
                      <div className="rounded-md border bg-muted/50 px-3 py-2 text-muted-foreground">
                        {user.email}
                        <span className="ml-2 text-xs">(non modifiable)</span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="bio">Biographie</Label>
                      <p className="text-sm text-muted-foreground">
                        Parlez de votre expertise en art et histoire de l’art
                      </p>
                      {isEditing ? (
                        <div>
                          <RichTextEditor
                            label="Biographie"
                            value={bio || ''}
                            onChange={value =>
                              setValue('bio', value || '', {
                                shouldDirty: true,
                              })
                            }
                            placeholder="Décrivez votre parcours, vos spécialisations, votre passion pour l’art…"
                            className="min-h-50"
                          />
                          {errors.bio && (
                            <p className="mt-1 text-sm text-destructive">{errors.bio.message}</p>
                          )}
                        </div>
                      ) : (
                        <div className="min-h-25 rounded-md border bg-muted/50 px-3 py-2">
                          {user.bio ? (
                            <Biography user={user} />
                          ) : (
                            <span className="text-muted-foreground italic">
                              Aucune biographie renseignée
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="cv">CV / Portfolio</Label>
                      <p className="text-sm text-muted-foreground">
                        Lien vers votre CV en ligne ou portfolio
                      </p>
                      {isEditing ? (
                        <div className="flex space-x-2">
                          <div className="flex-1">
                            <Input
                              id="cv"
                              {...register('cv')}
                              placeholder="https://mon-portfolio.com"
                              type="url"
                            />
                            {errors.cv && (
                              <p className="mt-1 text-sm text-destructive">{errors.cv.message}</p>
                            )}
                          </div>
                        </div>
                      ) : (
                        <div className="rounded-md border bg-muted/50 px-3 py-2">
                          {
                            // WARNING: check again before it becomes an href: the row may predate the check
                            user.cv && CvLinkSchema.safeParse(user.cv).success ? (
                              <a
                                href={user.cv}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center text-primary hover:underline"
                              >
                                <LinkIcon className="mr-2 size-4" />
                                {user.cv}
                              </a>
                            ) : (
                              <span className="text-muted-foreground italic">
                                Aucun CV/Portfolio renseigné
                              </span>
                            )
                          }
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
