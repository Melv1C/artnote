const LINK = /<a\b(?<attributes>[^>]*)>(?<text>[^<]*)<\/a>/gu;
const HREF = /\bhref="(?<href>[^"]*)"/u;
const ADDRESS = /^\s*https?:\/\//iu;

/**
 * A link whose text is a raw address shows only the site it points to: a long address would
 * otherwise run past a phone's screen. The link still opens the full address, and a link whose
 * words the writer chose keeps them.
 */
export function shortenAddressLinks(html: string) {
  return html.replaceAll(LINK, (link, attributes: string, text: string) => {
    const href = HREF.exec(attributes)?.groups?.href;

    if (!href || !ADDRESS.test(text) || !URL.canParse(href.replaceAll('&amp;', '&'))) {
      return link;
    }

    const site = new URL(href.replaceAll('&amp;', '&')).hostname.replace(/^www\./u, '');

    return `<a${attributes}>${site}</a>`;
  });
}

const FOOTNOTE_TAG = /<(?:sup|a|li)\b[^>]*>/gu;
const FOOTNOTE_ANCHOR = /\b(?<name>id="|href="#)(?=fn(?:ref)?:)/u;

/**
 * Every text numbers its footnotes from 1, so a page can hold several `#fn:1`. `textId` makes the
 * anchors of one text its own: the browser then jumps to the right footnote, and Back returns.
 */
export const ownFootnotes = (html: string, textId: string) =>
  html.replaceAll(FOOTNOTE_TAG, tag => tag.replace(FOOTNOTE_ANCHOR, `$<name>${textId}`));

const SCHEME = /^(?<scheme>[a-z][a-z0-9+.-]*):/iu;
const SAFE_SCHEMES = new Set(['http', 'https', 'mailto']);

/**
 * The address a writer typed for a link, ready for its `href`: one typed without its protocol
 * (`kikirpa.be`) opens over https, and only web and mail addresses are kept, so a link can never
 * run code. Null when there is nothing to link to.
 */
export function linkHref(typed: string) {
  const address = typed.trim();

  if (!address) {
    return null;
  }

  const scheme = SCHEME.exec(address)?.groups?.scheme;

  if (!scheme) {
    return `https://${address}`;
  }

  return SAFE_SCHEMES.has(scheme.toLowerCase()) ? address : null;
}
