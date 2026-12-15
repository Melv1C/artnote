import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { requestPasswordReset } from '@/lib/auth/client';
import { zodResolver } from '@hookform/resolvers/zod';
import { AlertCircle, Loader2, MailCheck } from 'lucide-react';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { ForgotPasswordSchema, type ForgotPasswordInput } from '@/schemas/user/password-reset';

/** Ask for a reset link. The answer is the same whether or not an account exists. */
export function ForgotPasswordForm() {
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<ForgotPasswordInput>({
    resolver: zodResolver(ForgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const isLoading = form.formState.isSubmitting;

  const onSubmit = async ({ email }: ForgotPasswordInput) => {
    setError(null);

    try {
      const result = await requestPasswordReset({
        email,
        redirectTo: '/reinitialiser-mot-de-passe',
      });

      if (result.error) {
        console.error('Password reset request error:', result.error);

        setError('Une erreur est survenue lors de l’envoi du lien');

        return;
      }

      setSent(true);
    } catch (error_) {
      console.error('Password reset request error:', error_);

      setError('Une erreur est survenue lors de l’envoi du lien');
    }
  };

  if (sent) {
    return (
      <Alert>
        <MailCheck className="h-4 w-4" />
        <AlertDescription>
          Si un compte existe pour cette adresse, vous allez recevoir un e-mail.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <Form {...form}>
      <form
        onSubmit={event => {
          void form.handleSubmit(onSubmit)(event);
        }}
        className="space-y-4"
      >
        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  spellCheck={false}
                  placeholder="vous@exemple.be"
                  disabled={isLoading}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" size="lg" className="w-full" disabled={isLoading}>
          {isLoading ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Envoi…
            </>
          ) : (
            'Envoyer le lien'
          )}
        </Button>
      </form>
    </Form>
  );
}
