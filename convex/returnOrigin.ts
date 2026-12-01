/**
 * (v3.0.13, audit du 01/12) Adresses où la connexion Discord a le droit de renvoyer le jeton de session.
 * Avant : n'importe quel site en « .pages.dev » (un domaine que tout le monde peut ouvrir) → un lien piégé suffisait à
 * prendre le compte d'un joueur. Maintenant : le site du jeu et ses aperçus (sous-domaines du même projet Cloudflare),
 * l'adresse FRONTEND_URL, et le développement local.
 */
const SITE_HOST = 'cardgamepriv.pages.dev';

export function isAllowedReturnOrigin(urlStr: string, frontendUrl = process.env.FRONTEND_URL): boolean {
  try {
    const u = new URL(urlStr);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') return false;
    if (u.hostname === 'localhost' || u.hostname === '127.0.0.1') return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(u.hostname) || /^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(u.hostname)) return true;
    if (u.protocol === 'https:' && (u.hostname === SITE_HOST || u.hostname.endsWith(`.${SITE_HOST}`))) return true;
    return !!frontendUrl && u.origin === new URL(frontendUrl).origin;
  } catch {
    return false;
  }
}
