import './drops.css';
import type { FunctionReturnType } from 'convex/server';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import type { RarityId } from '../core/rarity';

/**
 * DASHBOARD — onglet « 6★ tirés » (admin 30/11, demande de Hugo) : les 6★ et secrètes tirés sur 7 jours, jour par jour,
 * les plus récents d'abord (convex/adminDash.ts `drops6` ; au-delà de 7 jours la ligne est purgée). Chaque carte est
 * peinte EXACTEMENT comme l'image postée par le bot Discord (src/game/dropShot.ts, même gabarit que la carte 3D).
 * Toucher une carte : fiche avec « Changer l'image » → lien ou photo → le serveur la copie chez lui → aperçu
 * avant / après peint de la même façon → « Valider ». Rien ne change chez les joueurs : une image validée part au
 * prochain patch (lanceur Claude › Admin › « Images validées », scripts/images-validees.mjs).
 */

type Drop = FunctionReturnType<typeof api.adminDash.drops6>[number];

export interface DropsCtx {
  ask<T>(f: unknown, args?: object): Promise<T>;
  call<T>(f: unknown, args?: object): Promise<T>;
  run<T>(f: unknown, args?: object): Promise<T>;
  busy<T>(btn: HTMLButtonElement | null, fn: () => Promise<T>, ok?: (r: T) => string | void): Promise<T | undefined>;
  esc(s: unknown): string;
  fullDate(at: number): string;
  toast(msg: string, kind?: 'ok' | 'err'): void;
  catalog(): Promise<unknown>;
  openSheet(html: string): HTMLElement;
  closeSheet(): void;
  convexUrl: string;
}

const TZ = 'Europe/Paris';
const dayKey = new Intl.DateTimeFormat('fr-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const dayLabel = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, weekday: 'long', day: 'numeric', month: 'long' });
const hourFmt = new Intl.DateTimeFormat('fr-FR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' });

// ───────────── peinture (une à la fois, comme dans le jeu) ─────────────
let paintMod: Promise<typeof import('../game/dropShot')> | null = null;
const painted = new Map<string, Promise<string | null>>();
let chain: Promise<unknown> = Promise.resolve();
/** URL (blob:) de la carte peinte ; `image` = aperçu avec une autre illustration */
function paint(ctx: DropsCtx, cardId: string, rarity: string, image?: string): Promise<string | null> {
  const key = `${cardId}|${rarity}|${image ?? ''}`;
  let p = painted.get(key);
  if (!p) {
    p = new Promise<string | null>((done) => {
      chain = chain.then(async () => {
        try {
          await ctx.catalog();
          paintMod ??= import('../game/dropShot');
          const blob = await (await paintMod).paintDropShot(cardId, rarity as RarityId, image);
          done(blob ? URL.createObjectURL(blob) : null);
        } catch (e) {
          console.warn('[admin 6★] peinture', cardId, e);
          painted.delete(key);
          done(null);
        }
      });
    });
    painted.set(key, p);
  }
  return p;
}

let seen: IntersectionObserver | null = null;
function lazyPaint(ctx: DropsCtx, root: ParentNode) {
  seen?.disconnect();
  seen = new IntersectionObserver(
    (ents) => {
      for (const e of ents) {
        if (!e.isIntersecting) continue;
        const el = e.target as HTMLElement;
        seen!.unobserve(el);
        void paint(ctx, el.dataset.card!, el.dataset.rar!).then((url) => {
          if (url) el.innerHTML = `<img src="${url}" alt="">`;
          else el.classList.add('fail');
        });
      }
    },
    { rootMargin: '400px 0px' },
  );
  root.querySelectorAll<HTMLElement>('.d6-art[data-card]').forEach((el) => seen!.observe(el));
}

type Filter = '' | 'proposee' | 'validee' | 'nouvelle';
let filter: Filter = '';
let query = '';
const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

function stateOf(d: Drop): ['proposee' | 'validee' | '', string] {
  if (!d.fix) return ['', ''];
  return d.fix.validatedAt ? ['validee', 'Image validée'] : ['proposee', 'Image proposée'];
}

export async function viewDrops(v: HTMLElement, ctx: DropsCtx) {
  const { esc } = ctx;
  const all = await ctx.ask<Drop[]>(api.adminDash.drops6);
  const draw = () => {
    const q = fold(query.trim());
    const list = all.filter((d) => {
      if (filter === 'nouvelle' && !d.isNew) return false;
      if ((filter === 'proposee' || filter === 'validee') && stateOf(d)[0] !== filter) return false;
      return !q || fold(`${d.name} ${d.player}`).includes(q);
    });
    const days = new Map<string, Drop[]>();
    for (const d of list) {
      const k = dayKey.format(d.at);
      if (!days.has(k)) days.set(k, []);
      days.get(k)!.push(d);
    }
    const today = dayKey.format(Date.now());
    const yest = dayKey.format(Date.now() - 86_400_000);
    const n = (f: Filter) => all.filter((d) => (f === 'nouvelle' ? d.isNew : stateOf(d)[0] === f)).length;
    const chip = (f: Filter, l: string, c?: number) => `<button type="button" class="chip${filter === f ? ' on' : ''}" data-f="${f}">${l}${c !== undefined ? ` <i>${c}</i>` : ''}</button>`;
    v.innerHTML = `
      <p class="muted small d6-intro">Les 6★ et secrètes tirés ces 7 derniers jours (ensuite ils s’effacent), peints comme sur le bot Discord. Touche une carte pour changer son image : elle part au prochain patch une fois validée.</p>
      <div class="d6-bar">
        <input type="search" class="d6-q" placeholder="Carte ou joueur" value="${esc(query)}" autocomplete="off">
      </div>
      <div class="chips small">${chip('', 'Tous', all.length)}${chip('nouvelle', '1re sortie', n('nouvelle'))}${chip('proposee', 'Image proposée', n('proposee'))}${chip('validee', 'Validée', n('validee'))}</div>
      ${
        [...days]
          .map(([k, ds]) => {
            const label = k === today ? 'Aujourd’hui' : k === yest ? 'Hier' : dayLabel.format(ds[0].at);
            return `<section class="d6-day"><h2>${esc(label)} <span class="muted">${ds.length}</span></h2><div class="d6-grid">${ds.map(tile).join('')}</div></section>`;
          })
          .join('') || '<p class="empty">Aucun 6★ tiré sur 7 jours' + (q || filter ? ' avec ce filtre' : '') + '.</p>'
      }`;
    lazyPaint(ctx, v);
    const qi = v.querySelector<HTMLInputElement>('.d6-q')!;
    qi.addEventListener('input', () => {
      query = qi.value;
      const pos = qi.selectionStart;
      draw();
      const ni = v.querySelector<HTMLInputElement>('.d6-q')!;
      ni.focus();
      ni.setSelectionRange(pos, pos);
    });
    v.querySelectorAll<HTMLButtonElement>('[data-f]').forEach((b) =>
      b.addEventListener('click', () => {
        filter = b.dataset.f as Filter;
        draw();
      }),
    );
    v.querySelectorAll<HTMLElement>('.d6-tile').forEach((el) =>
      el.addEventListener('click', () => {
        const d = all.find((x) => x.id === el.dataset.id)!;
        openDrop(ctx, d, all, () => void viewDrops(v, ctx));
      }),
    );
  };
  const tile = (d: Drop) => {
    const [st, stL] = stateOf(d);
    return `<button type="button" class="d6-tile" data-id="${esc(d.id)}">
      <span class="d6-art" data-card="${esc(d.cardId)}" data-rar="${esc(d.rarity)}"></span>
      ${st ? `<span class="d6-st st-${st}">${stL}</span>` : ''}
      <span class="d6-meta"><b>${esc(d.name)}</b><small>${esc(d.player)} · ${hourFmt.format(d.at)}${d.rarity === 'secret' ? ' · secrète' : ''}${d.isNew ? ' · 1re sortie' : ''}</small></span>
    </button>`;
  };
  draw();
}

/** Fiche d'un drop : la carte (comme sur Discord), qui l'a tirée, et l'image de remplacement. */
function openDrop(ctx: DropsCtx, d: Drop, all: Drop[], reload: () => void) {
  const { esc } = ctx;
  const others = all.filter((x) => x.cardId === d.cardId && x.id !== d.id);
  const inner = ctx.openSheet(`
    <header class="sheet-head">
      <div><h2>${esc(d.name)}</h2><p class="muted small">Tirée par <b>${esc(d.player)}</b> · ${esc(ctx.fullDate(d.at))} · n° ${d.mint}${d.rarity === 'secret' ? ' · secrète' : ''}${d.isNew ? ' · 1re sortie' : ''}${d.posted ? '' : ' · pas encore postée sur Discord'}</p>
      ${others.length ? `<p class="muted small">Aussi tirée ${others.length} autre${others.length > 1 ? 's' : ''} fois cette semaine.</p>` : ''}</div>
      <button class="icon close" type="button" aria-label="Fermer">✕</button>
    </header>
    <div class="d6-cmp">
      <figure><span class="d6-art big" data-k="avant"><span class="loading">…</span></span><figcaption>Actuelle (comme sur Discord)</figcaption></figure>
      <figure class="d6-after" hidden><span class="d6-art big" data-k="apres"></span><figcaption class="d6-after-cap">Avec la nouvelle image</figcaption></figure>
    </div>
    <div class="d6-state"></div>
    <form class="panel d6-form">
      <h3>Changer l’image</h3>
      <input name="url" type="url" inputmode="url" placeholder="Lien de l’image (https://…)" autocomplete="off">
      <label class="d6-file btn ghost">📷 Photo / fichier<input name="file" type="file" accept="image/png,image/jpeg,image/webp,image/avif,image/gif" hidden></label>
      <p class="muted small d6-fname"></p>
      <div class="actions"><button class="btn accent" type="submit">Voir l’aperçu</button></div>
      <p class="muted small">L’image est copiée sur le serveur (le lien peut disparaître ensuite). Rien ne change chez les joueurs avant le patch.</p>
    </form>
    <p class="muted small"><code>${esc(d.cardId)}</code></p>`);
  inner.querySelector('.close')!.addEventListener('click', ctx.closeSheet);
  const before = inner.querySelector<HTMLElement>('[data-k=avant]')!;
  void paint(ctx, d.cardId, d.rarity).then((u) => (before.innerHTML = u ? `<img src="${u}" alt="">` : '<span class="muted small">Peinture impossible</span>'));

  const afterFig = inner.querySelector<HTMLElement>('.d6-after')!;
  const after = inner.querySelector<HTMLElement>('[data-k=apres]')!;
  const stateEl = inner.querySelector<HTMLElement>('.d6-state')!;
  let fix = d.fix;
  const showAfter = async (url: string) => {
    afterFig.hidden = false;
    after.innerHTML = '<span class="loading">Peinture…</span>';
    const u = await paint(ctx, d.cardId, d.rarity, url);
    // peinture impossible (image illisible) : l'image brute, pour juger quand même
    after.innerHTML = u ? `<img src="${u}" alt="">` : `<img class="raw" src="${esc(url)}" alt="">`;
    inner.querySelector('.d6-after-cap')!.textContent = u ? 'Avec la nouvelle image' : 'Nouvelle image (aperçu de carte impossible)';
  };
  const drawState = () => {
    if (!fix) {
      stateEl.innerHTML = '';
      return;
    }
    const ok = !!fix.validatedAt;
    stateEl.innerHTML = `<div class="panel d6-val ${ok ? 'ok' : ''}">
      <p>${ok ? `<b>Validée</b> par ${esc(fix.validatedBy ?? '?')} · part au prochain patch` : `<b>Image proposée</b> par ${esc(fix.by)} · regarde l’aperçu puis valide`}</p>
      <div class="actions">${ok ? '<button type="button" class="btn sm ghost" data-unval>Retirer la validation</button>' : '<button type="button" class="btn accent" data-val>✓ Valider cette image</button>'}</div>
    </div>`;
    stateEl.querySelector<HTMLButtonElement>('[data-val]')?.addEventListener('click', (e) =>
      void ctx.busy(e.currentTarget as HTMLButtonElement, () => ctx.call<string>(api.adminDash.validateImage, { id: fix!.id as Id<'cardFixes'>, ok: true }), (r) => {
        fix = { ...fix!, validatedAt: Date.now(), validatedBy: 'toi' };
        drawState();
        reload();
        return r;
      }),
    );
    stateEl.querySelector<HTMLButtonElement>('[data-unval]')?.addEventListener('click', (e) =>
      void ctx.busy(e.currentTarget as HTMLButtonElement, () => ctx.call<string>(api.adminDash.validateImage, { id: fix!.id as Id<'cardFixes'>, ok: false }), (r) => {
        fix = { ...fix!, validatedAt: undefined, validatedBy: undefined };
        drawState();
        reload();
        return r;
      }),
    );
  };
  if (fix?.image) void showAfter(fix.image);
  drawState();

  const form = inner.querySelector<HTMLFormElement>('.d6-form')!;
  const fileIn = form.querySelector<HTMLInputElement>('input[type=file]')!;
  const urlIn = form.querySelector<HTMLInputElement>('input[name=url]')!;
  fileIn.addEventListener('change', () => {
    form.querySelector('.d6-fname')!.textContent = fileIn.files?.[0] ? `Photo : ${fileIn.files[0].name}` : '';
    if (fileIn.files?.[0]) urlIn.value = '';
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const file = fileIn.files?.[0];
    const url = urlIn.value.trim();
    if (!file && !url) return ctx.toast('Colle un lien ou choisis une photo.', 'err');
    void ctx.busy(form.querySelector<HTMLButtonElement>('button[type=submit]'), async () => {
      let storageId: string | undefined;
      if (file) {
        if (file.size > 12 * 1024 * 1024) throw new Error('Photo trop lourde (12 Mo max).');
        const up = await ctx.call<string>(api.adminDash.imageUploadUrl);
        const r = await fetch(up, { method: 'POST', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
        if (!r.ok) throw new Error('Envoi de la photo raté, réessaie.');
        storageId = ((await r.json()) as { storageId: string }).storageId;
      }
      return await ctx.run<{ name: string; url: string }>(api.adminDash.proposeImage, { cardId: d.cardId, ...(storageId ? { storageId } : { url }) });
    }, (r) => {
      fix = { id: fix?.id ?? '', image: r.url, by: 'toi', validatedAt: undefined, validatedBy: undefined };
      void showAfter(r.url);
      fileIn.value = '';
      urlIn.value = '';
      form.querySelector('.d6-fname')!.textContent = '';
      // l'id de la ligne vient du serveur : relecture, puis l'état (bouton Valider) se met à jour
      void ctx.ask<Drop[]>(api.adminDash.drops6).then((list) => {
        const nd = list.find((x) => x.cardId === d.cardId);
        if (nd?.fix) fix = nd.fix;
        drawState();
      });
      reload();
      return `Aperçu prêt : vérifie puis valide.`;
    });
  });
}
