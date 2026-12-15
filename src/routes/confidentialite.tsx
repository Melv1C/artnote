import { READING_TIME_BRACKETS } from '@/features/analytics/lib/umami';
import {
  VIEW_DEDUPLICATION_WINDOW_MS,
  VIEW_RECORD_RETENTION_MS,
} from '@/features/artworks/lib/view-count';
import { formatDuration } from '@/lib/text/format';
import { pageMeta } from '@/lib/seo';
import { pageTitle } from '@/lib/site';
import { Link, createFileRoute } from '@tanstack/react-router';

/** "moins de 30 secondes, de 30 secondes à 2 minutes, … ou plus de 5 minutes" */
const readingTimeBrackets = new Intl.ListFormat('fr', { type: 'disjunction' }).format(
  READING_TIME_BRACKETS.map(({ belowMs }, index) => {
    if (index === 0) return `moins de ${formatDuration(belowMs)}`;
    const fromMs = READING_TIME_BRACKETS[index - 1].belowMs;
    return belowMs === Infinity
      ? `plus de ${formatDuration(fromMs)}`
      : `de ${formatDuration(fromMs)} à ${formatDuration(belowMs)}`;
  }),
);

export const Route = createFileRoute('/confidentialite')({
  head: () => ({
    meta: pageMeta(
      pageTitle('Confidentialité'),
      'Ce qu’ArtNote mesure de ses visites, comment, et les cookies utilisés par le site.',
    ),
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <div className="page-width">
      <article className="max-w-3xl space-y-10 pt-6 pb-10 leading-relaxed md:pt-12">
        <header className="space-y-4">
          <h1 className="font-serif text-4xl font-medium tracking-tight md:text-5xl">
            Confidentialité
          </h1>
          <p className="text-lg text-muted-foreground">
            ArtNote mesure la fréquentation de ses pages pour savoir quelles notices intéressent ses
            lecteurs. Cette page explique ce qui est mesuré, comment, et ce qui est conservé.
          </p>
        </header>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">Mesure d’audience</h2>
          <p>
            La fréquentation est mesurée avec{' '}
            <a
              href="https://umami.is"
              className="text-primary underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              Umami
            </a>
            , un outil de mesure d’audience respectueux de la vie privée, hébergé dans l’Union
            européenne.
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              Umami ne dépose aucun cookie et n’enregistre rien d’autre dans votre navigateur : vous
              n’êtes pas suivi d’une visite à l’autre.
            </li>
            <li>
              Aucune donnée personnelle n’est collectée : ni nom, ni adresse e-mail, ni adresse
              réseau (IP) conservée. Umami retient les pages consultées, le site d’où vous venez,
              votre pays et votre région, votre type d’appareil, son système et la taille de son
              écran, votre navigateur et sa langue, ainsi que la notice lue et le temps passé
              dessus, par tranche : {readingTimeBrackets}.
            </li>
            <li>
              Les paramètres des adresses visitées, comme les termes de recherche, ne sont pas
              envoyés.
            </li>
            <li>
              Si votre navigateur envoie le signal « Do Not Track » (« Ne pas me pister »), rien
              n’est mesuré.
            </li>
            <li>Les pages réservées aux administrateurs ne sont pas mesurées.</li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">Nombre de vues des notices</h2>
          <p>
            ArtNote compte les vues de chaque notice, que voient ses rédacteurs. Pour ne compter
            qu’une fois un même lecteur qui recharge la page, ArtNote compte au plus une vue toutes
            les {formatDuration(VIEW_DEDUPLICATION_WINDOW_MS)} pour une même notice et une même
            adresse réseau (IP).
          </p>
          <ul className="list-disc pl-6 space-y-2">
            <li>
              L’adresse réseau n’est jamais enregistrée telle quelle : seule une empreinte salée, un
              hachage, en est conservée, qui ne permet pas de retrouver directement l’adresse.
            </li>
            <li>
              Ces empreintes sont supprimées chaque nuit dès qu’elles ont plus de{' '}
              {formatDuration(VIEW_RECORD_RETENTION_MS)}.
            </li>
          </ul>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">Carte des lieux</h2>
          <p>
            La{' '}
            <Link to="/carte" className="text-primary underline underline-offset-4">
              carte
            </Link>{' '}
            charge ses images depuis{' '}
            <a
              href="https://openfreemap.org"
              className="text-primary underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              OpenFreeMap
            </a>
            , un service de cartes libre construit sur les données d’OpenStreetMap. Comme tout site
            que votre navigateur contacte, OpenFreeMap reçoit alors votre adresse réseau (IP). Parmi
            les pages publiques, seule la carte le contacte : la lecture des notices n’en dépend
            pas.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">Notices enregistrées</h2>
          <p>
            Un compte connecté peut enregistrer des notices pour les retrouver. ArtNote conserve
            alors la liste des notices que ce compte a enregistrées. Seul ce compte la voit : ni les
            rédacteurs ni les autres lecteurs n’y ont accès. Une notice enregistrée est supprimée
            avec le compte ou avec la notice.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">Notifications</h2>
          <p>
            Avec la cloche en haut de l’écran, ou depuis la page des{' '}
            <Link to="/artworks" className="text-primary underline underline-offset-4">
              notices
            </Link>
            , vous pouvez demander à recevoir une notification à chaque nouvelle notice. Votre
            navigateur crée alors un abonnement : une adresse d’envoi propre à cet appareil, fournie
            par le service de notifications de son fabricant (Google, Apple, Mozilla…), et deux clés
            qui chiffrent les notifications. ArtNote conserve cet abonnement, sans lien avec un
            compte, pour seule fin de vous envoyer ces notifications.
          </p>
          <p>
            Pour arrêter, choisissez « Ne plus me prévenir » sous la cloche : l’abonnement est
            supprimé. Il l’est aussi quand le service de notifications le signale comme disparu, par
            exemple après la désinstallation d’ArtNote ou l’effacement des données du navigateur.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">E-mails</h2>
          <p>
            ArtNote vous envoie deux liens par e-mail : le lien qui confirme votre adresse quand
            vous créez un compte, et le lien qui réinitialise votre mot de passe quand vous le
            demandez. Ces e-mails partent avec{' '}
            <a
              href="https://resend.com"
              className="text-primary underline underline-offset-4"
              target="_blank"
              rel="noreferrer"
            >
              Resend
            </a>
            , un service d’envoi d’e-mails. Resend reçoit alors votre adresse e-mail, pour seule fin
            d’envoyer ces messages.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">Cookies</h2>
          <p>
            La lecture du site ne dépose aucun cookie. Seuls les comptes connectés reçoivent des
            cookies de connexion, strictement nécessaires pour rester connecté, qui sont supprimés à
            la déconnexion ou à leur expiration. Le tableau de bord des administrateurs retient
            aussi dans un cookie si son menu latéral est ouvert.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-serif text-2xl font-medium">Contact</h2>
          <p>
            Pour toute question sur vos données, écrivez-nous à l’une des adresses de la page{' '}
            <Link to="/about" className="text-primary underline underline-offset-4">
              À propos
            </Link>
            .
          </p>
        </section>
      </article>
    </div>
  );
}
