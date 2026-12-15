import { FullPageMessage } from '@/components/full-page-message';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { resetPassword } from '@/lib/auth/client';
import { ResetPasswordSchema, type ResetPasswordInput } from '@/schemas/user/password-reset';
import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { AuthDialog } from './auth-dialog';
import { PasswordInput } from './password-input';

/** Set a new password from the token of a reset email, then sign in with it. */
export function ResetPasswordPage({ token }: { token: string | undefined }) {
  const [state, setState] = useState<'form' | 'invalid' | 'done'>(token ? 'form' : 'invalid');
  const [signingIn, setSigningIn] = useState(false);

  const signInButton = <Button onClick={() => setSigningIn(true)}>Se connecter</Button>;

  return (
    <>
      {state === 'invalid' && (
        <FullPageMessage title="Ce lien n’est plus valide." actions={signInButton}>
          Un lien de réinitialisation sert une seule fois et expire après une heure. Demandez-en un
          nouveau avec « Mot de passe oublié ? » dans la fenêtre de connexion.
        </FullPageMessage>
      )}
      {state === 'done' && (
        <FullPageMessage title="Votre mot de passe a été changé." actions={signInButton}>
          Connectez-vous avec votre nouveau mot de passe. Vos autres appareils ont été déconnectés.
        </FullPageMessage>
      )}
      {state === 'form' && token && (
        <ResetPasswordForm
          token={token}
          onInvalidToken={() => setState('invalid')}
          onSuccess={() => {
            setState('done');

            setSigningIn(true);
          }}
        />
      )}
      <AuthDialog open={signingIn} onOpenChange={setSigningIn} />
    </>
  );
}

function ResetPasswordForm({
  token,
  onInvalidToken,
  onSuccess,
}: {
  token: string;
  onInvalidToken: () => void;
  onSuccess: () => void;
}) {
  const form = useForm<ResetPasswordInput>({
    resolver: zodResolver(ResetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  const isLoading = form.formState.isSubmitting;

  const onSubmit = async ({ password }: ResetPasswordInput) => {
    try {
      const result = await resetPassword({ newPassword: password, token });

      if (result.error) {
        if (result.error.code === 'INVALID_TOKEN') {
          onInvalidToken();
        } else {
          console.error('Password reset error:', result.error);

          toast.error('Une erreur est survenue lors du changement de mot de passe');
        }

        return;
      }

      onSuccess();
    } catch (error) {
      console.error('Password reset error:', error);

      toast.error('Une erreur est survenue lors du changement de mot de passe');
    }
  };

  return (
    <div className="page-width flex min-h-[60svh] items-center justify-center py-16">
      <div className="w-full max-w-sm space-y-6">
        <div className="space-y-2 text-center">
          <h1 className="font-serif text-3xl font-medium tracking-tight">Nouveau mot de passe</h1>
          <p className="text-muted-foreground">Choisissez le mot de passe de votre compte.</p>
        </div>
        <Form {...form}>
          <form
            onSubmit={event => {
              void form.handleSubmit(onSubmit)(event);
            }}
            className="space-y-4"
          >
            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nouveau mot de passe</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" disabled={isLoading} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <FormField
              control={form.control}
              name="confirmPassword"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Confirmer le mot de passe</FormLabel>
                  <FormControl>
                    <PasswordInput autoComplete="new-password" disabled={isLoading} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Changement…
                </>
              ) : (
                'Changer le mot de passe'
              )}
            </Button>
          </form>
        </Form>
      </div>
    </div>
  );
}
