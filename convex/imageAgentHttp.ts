import { httpAction } from './_generated/server';
import { internal } from './_generated/api';
import { sign, usd } from './imageAgentLib';

/**
 * (30/11) Pages du réparateur d'images, ouvertes depuis les MP du bot (téléphone de Tom) — liens signés, rien d'indexé :
 *  - /images-auto/fiche?f=<remplacement>&k=… ou ?j=<fiche>&k=… : avant / après, diagnostic, provenance ; boutons
 *    Publier (image proposée), Annuler, Annuler et réessayer, Valider, Relancer (une remarque nourrit la mémoire) ;
 *  - /images-auto?k=… : journal (pause, coût du jour et du mois, cartes traitées, leçons — chacune supprimable).
 * Un GET n'agit jamais (Discord ouvre les liens pour l'aperçu) : les actions passent par un formulaire POST signé.
 */

const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!);
const linkify = (s: string) => esc(s).replace(/https?:\/\/[^\s<]+/g, (u) => `<a href="${u}" target="_blank" rel="noreferrer">${u.length > 70 ? `${u.slice(0, 67)}…` : u}</a>`);
const date = (t: number) => new Date(t).toLocaleString('fr-FR', { timeZone: 'Europe/Paris', dateStyle: 'short', timeStyle: 'short' });
const STATUS: Record<string, string> = { attente: 'en file', encours: 'en cours', remplacee: 'remplacée', gardee: 'gardée', doute: 'doute (rien changé)', echec: 'échec', active: 'en ligne', confirmee: 'confirmée (14 j sans signalement)', validee: 'validée par Tom', resignalee: 're-signalée', annulee: 'annulée', remplacee_fix: 'remplacée depuis', proposee: 'proposée (pas en ligne)' };

/** comparaison en temps constant (signature des liens) */
function same(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
/** la signature couvre tout le lien : remplacement (f) OU fiche (j), jamais l'un pour l'autre */
const linkOk = async (secret: string, f: string, j: string, k: string) => same(k, await sign(secret, `f:${f}|j:${f ? '' : j}`));

function page(title: string, body: string, status = 200) {
  const html = `<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title>
<style>body{font:15px/1.45 system-ui,sans-serif;margin:0;padding:16px;background:#111;color:#eee;max-width:760px}h1{font-size:19px;margin:0 0 4px}small,.m{color:#aaa}a{color:#8cf}
.ba{display:flex;gap:10px;margin:14px 0}.ba figure{flex:1;margin:0}.ba img{width:100%;border-radius:8px;background:#222}.ba figcaption{font-size:12px;color:#aaa;text-align:center}
.box{background:#1c1c1c;border:1px solid #333;border-radius:10px;padding:10px 12px;margin:10px 0}textarea{width:100%;box-sizing:border-box;min-height:70px;background:#000;color:#eee;border:1px solid #444;border-radius:8px;padding:8px;font:inherit}
button{font:inherit;padding:10px 14px;border-radius:999px;border:1px solid #555;background:#2a2a2a;color:#eee;margin:8px 6px 0 0}button.no{border-color:#a55}button.ok{border-color:#5a5}button.x{padding:2px 9px;margin:0}
.msg{background:#243;border-radius:8px;padding:8px 10px}table{border-collapse:collapse;width:100%;font-size:13px}td{border-top:1px solid #333;padding:6px 4px;vertical-align:top}</style></head><body>${body}</body></html>`;
  return new Response(html, { status, headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' } });
}

const LIVE = ['active', 'confirmee', 'validee', 'resignalee'];

export const ficheGet = httpAction(async (ctx, request) => {
  const u = new URL(request.url);
  const f = u.searchParams.get('f') ?? '';
  const j = f ? '' : (u.searchParams.get('j') ?? '');
  const k = u.searchParams.get('k') ?? '';
  const d = await ctx.runQuery(internal.imageAgent.ficheData, { ...(f ? { fixId: f } : {}), ...(j ? { jobId: j } : {}) });
  if (!d || !(await linkOk(d.secret, f, j, k))) return page('Lien invalide', '<h1>Lien invalide ou expiré</h1>', 403);
  if (!d.card) return page('Introuvable', '<h1>Fiche introuvable</h1>', 404);
  const msg = u.searchParams.get('m');
  const hidden = `<input type="hidden" name="f" value="${esc(f)}"><input type="hidden" name="j" value="${esc(j)}"><input type="hidden" name="k" value="${esc(k)}">`;
  const parts: string[] = [`<h1>${esc(d.card.name)}</h1><small>${esc(d.card.family)} · ${'★'.repeat(Math.min(6, d.card.stars))}</small>`];
  if (msg) parts.push(`<p class="msg">${esc(msg)}</p>`);
  const busy = d.job?.status === 'encours';
  if (d.fix) {
    const proposed = d.fix.state === 'proposee';
    parts.push(`<div class="ba"><figure><img src="${esc(d.card.original)}" alt=""><figcaption>avant (catalogue)</figcaption></figure><figure><img src="${esc(d.fix.url)}" alt=""><figcaption>${proposed ? 'proposée par l’agent' : 'après (agent)'}</figcaption></figure></div>`);
    parts.push(
      `<div class="box"><b>État :</b> ${esc(STATUS[d.fix.state === 'remplacee' ? 'remplacee_fix' : d.fix.state] ?? d.fix.state)} · ${date(d.fix.at)} · ${usd(d.fix.cost)}<br><b>Problème :</b> ${esc(d.fix.diagnosis)}<br><b>Choix :</b> ${linkify(d.fix.rationale)}<br><b>Provenance :</b> ${esc(d.fix.provenance)}<br><b>Source :</b> ${linkify(d.fix.sourcePage || d.fix.source)}${d.fix.feedback ? `<br><b>Retour :</b> ${esc(d.fix.feedback)}` : ''}</div>`,
    );
    if (busy) parts.push('<p class="m">L’agent travaille sur cette carte en ce moment : reviens dans quelques minutes.</p>');
    else if (proposed)
      parts.push(`<form method="post" class="box">${hidden}<textarea name="texte" placeholder="Remarque (facultatif)"></textarea><br><button class="ok" name="action" value="publier">Publier chez les joueurs</button></form>`);
    else if (LIVE.includes(d.fix.state))
      parts.push(
        `<form method="post" class="box">${hidden}<textarea name="texte" placeholder="Pourquoi ? (facultatif : l'agent en tire une leçon pour la suite)"></textarea><br>` +
          `<button class="no" name="action" value="annuler">Annuler (remettre l'ancienne)</button><button name="action" value="reessayer">Annuler et réessayer</button>` +
          (d.fix.state === 'active' || d.fix.state === 'confirmee' ? `<button class="ok" name="action" value="valider">Valider</button>` : '') +
          `</form>`,
      );
  } else if (d.card.original) parts.push(`<div class="ba"><figure><img src="${esc(d.card.original)}" alt=""><figcaption>image actuelle (catalogue)</figcaption></figure></div>`);
  if (d.job) {
    parts.push(`<div class="box"><b>Fiche :</b> ${esc(STATUS[d.job.status] ?? d.job.status)} · ${d.job.runs} passage(s) · ${usd(d.job.cost)}${d.job.diagnosis ? `<br><b>Diagnostic :</b> ${esc(d.job.diagnosis)}` : ''}${d.job.note ? `<br><b>Note :</b> ${linkify(d.job.note)}` : ''}</div>`);
    if (!d.fix && !busy && d.job.status !== 'attente')
      parts.push(`<form method="post" class="box">${hidden}<textarea name="texte" placeholder="Consigne pour l'agent (ex. : prends la photo de sa page Wikipédia ; ou colle l'adresse d'une image)"></textarea><br><button class="ok" name="action" value="relancer">Relancer l'agent</button></form>`);
  }
  parts.push(`<p class="m"><a href="/images-auto?k=${await sign(d.secret, 'journal')}">Journal du réparateur et mémoire</a></p>`);
  return page(d.card.name, parts.join('\n'));
});

export const fichePost = httpAction(async (ctx, request) => {
  const form = await request.formData();
  const get = (n: string) => String(form.get(n) ?? '');
  const f = get('f'), j = f ? '' : get('j'), k = get('k'), action = get('action');
  const d = await ctx.runQuery(internal.imageAgent.ficheData, { ...(f ? { fixId: f } : {}), ...(j ? { jobId: j } : {}) });
  if (!d || !(await linkOk(d.secret, f, j, k))) return page('Lien invalide', '<h1>Lien invalide ou expiré</h1>', 403);
  if (action !== 'annuler' && action !== 'reessayer' && action !== 'valider' && action !== 'relancer' && action !== 'publier') return page('Action inconnue', '<h1>Action inconnue</h1>', 400);
  const r = await ctx.runMutation(internal.imageAgent.ficheAct, { action, ...(f ? { fixId: f } : {}), ...(j ? { jobId: j } : {}), text: get('texte') });
  let msg = r.msg;
  if (r.publish) await ctx.runAction(internal.imageAgentRun.publishIndex, {}).catch(() => (msg += ' (index pas encore republié : la tâche de 15 min s’en charge)'));
  const back = new URL(request.url);
  back.search = new URLSearchParams({ ...(f ? { f } : { j }), k, m: msg }).toString();
  return new Response(null, { status: 303, headers: { Location: back.toString() } });
});

export const journalGet = httpAction(async (ctx, request) => {
  const u = new URL(request.url);
  const k = u.searchParams.get('k') ?? '';
  const d = await ctx.runQuery(internal.imageAgent.journalData, {});
  if (!d || !same(k, await sign(d.secret, 'journal'))) return page('Lien invalide', '<h1>Lien invalide</h1>', 403);
  const s = d.state;
  const msg = u.searchParams.get('m');
  const rows = await Promise.all(
    d.jobs.map(async (j) => `<tr><td><a href="/images-auto/fiche?j=${j.id}&k=${await sign(d.secret, `f:|j:${j.id}`)}">${esc(j.name)}</a><br><small>${date(j.at)}</small></td><td>${esc(STATUS[j.status] ?? j.status)}</td><td>${esc(j.diagnosis)}${j.note ? `<br><small>${linkify(j.note)}</small>` : ''}</td><td>${j.runs}× · ${usd(j.cost)}</td></tr>`),
  );
  const lessons = d.lessons.map(
    (l) =>
      `<tr><td>${l.weight}</td><td>${esc(l.text)}<br><small>${esc(l.scope)} · ${esc(l.origin)} · ${l.wins} ✓ ${l.fails} ✗</small></td><td><form method="post"><input type="hidden" name="k" value="${esc(k)}"><input type="hidden" name="lecon" value="${esc(l.id)}"><button class="x no" title="Retirer de la mémoire">✕</button></form></td></tr>`,
  );
  return page(
    'Réparateur d’images',
    `<h1>Réparateur d'images</h1>${msg ? `<p class="msg">${esc(msg)}</p>` : ''}<p class="m">${s.pausedUntil > Date.now() ? `⏸ en pause jusqu'au ${date(s.pausedUntil)} : ${esc(s.pauseReason)}<br>` : ''}Aujourd'hui : ${s.runsToday} passage(s), ${usd(s.costToday)} · ce mois (${esc(s.month)}) : ${usd(s.costMonth)}</p>` +
      `<h2>Cartes</h2><table>${rows.join('') || '<tr><td>Aucune pour l’instant.</td></tr>'}</table><h2>Mémoire (${d.lessons.length} leçons)</h2><table>${lessons.join('')}</table>`,
  );
});

/** journal : retirer une leçon de la mémoire */
export const journalPost = httpAction(async (ctx, request) => {
  const form = await request.formData();
  const k = String(form.get('k') ?? '');
  const d = await ctx.runQuery(internal.imageAgent.journalData, {});
  if (!d || !same(k, await sign(d.secret, 'journal'))) return page('Lien invalide', '<h1>Lien invalide</h1>', 403);
  const ok = await ctx.runMutation(internal.imageAgent.deleteLesson, { lessonId: String(form.get('lecon') ?? '') });
  const back = new URL(request.url);
  back.search = new URLSearchParams({ k, m: ok ? 'Leçon retirée de la mémoire.' : 'Leçon introuvable.' }).toString();
  return new Response(null, { status: 303, headers: { Location: back.toString() } });
});
