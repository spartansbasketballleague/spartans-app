import { Game, isAdultDivision } from './games';
import { parseDate } from './format';
import { buildStandings } from './standings';

// Weekly Wrapped: one slideshow per week (Monday to Sunday) made from the
// league's Instagram posts plus that week's results. Posts come from the
// weekly_wrapped_posts table; results are worked out here from the games the
// app already has, so youth games only ever contribute team names and scores.

export type WrappedPost = {
  id: number | string;
  week_start: string; // Monday, YYYY-MM-DD
  media_type: string; // IMAGE, VIDEO or CAROUSEL_ALBUM
  media_url: string | null;
  thumbnail_url: string | null;
  caption: string | null;
  permalink: string | null;
  posted_at: string;
};

export type Slide =
  | { kind: 'cover'; key: string; range: string }
  | { kind: 'post'; key: string; image: string; caption: string; video: boolean; link: string | null }
  | { kind: 'scores'; key: string; played: number; games: { game: Game; note: string }[] }
  | { kind: 'scorer'; key: string; name: string; team: string; pts: number; against: string }
  | { kind: 'leaders'; key: string; rows: { division: string; team: string; record: string }[] }
  | { kind: 'end'; key: string };

export const MAX_POSTS = 12;
const MAX_AGE_DAYS = 21; // after a long quiet spell the card goes away

const pad = (x: number) => String(x).padStart(2, '0');
const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

export function addDays(date: string, days: number) {
  const d = parseDate(date);
  d.setDate(d.getDate() + days);
  return iso(d);
}

/** Monday of the last week that has fully finished. */
export function lastFinishedWeek(now = new Date()) {
  const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7) - 7);
  return iso(d);
}

/** Oldest week still worth showing on the Scores tab. */
export function oldestWeek(now = new Date()) {
  return addDays(lastFinishedWeek(now), -MAX_AGE_DAYS + 7);
}

export function weekRange(weekStart: string) {
  const a = parseDate(weekStart);
  const b = parseDate(addDays(weekStart, 6));
  const m = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' });
  return a.getMonth() === b.getMonth() ? `${m(a)} ${a.getDate()} – ${b.getDate()}` : `${m(a)} ${a.getDate()} – ${m(b)} ${b.getDate()}`;
}

/** Caption without the trailing hashtags, cut to its opening lines. */
export function shortCaption(raw: string | null, max = 150) {
  const text = (raw ?? '')
    .replace(/#[\p{L}\p{N}_]+/gu, '')
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .slice(0, 2)
    .join('\n');
  const chars = Array.from(text); // keeps emoji whole
  if (chars.length <= max) return text;
  return `${chars.slice(0, max).join('').replace(/\s+\S*$/, '')}…`;
}

function safeLink(url: string | null) {
  return url && /^https:\/\/(www\.)?instagram\.com\//.test(url) ? url : null;
}

export function buildSlides(weekStart: string, posts: WrappedPost[], games: Game[]): Slide[] {
  const end = addDays(weekStart, 6);
  const slides: Slide[] = [{ kind: 'cover', key: 'cover', range: weekRange(weekStart) }];

  const usable = posts
    .map((p) => ({ p, image: p.media_type === 'VIDEO' ? p.thumbnail_url : p.media_url ?? p.thumbnail_url }))
    .filter((x): x is { p: WrappedPost; image: string } => !!x.image)
    .sort((a, b) => a.p.posted_at.localeCompare(b.p.posted_at))
    .slice(-MAX_POSTS);
  for (const { p, image } of usable) {
    slides.push({ kind: 'post', key: `post-${p.id}`, image, caption: shortCaption(p.caption), video: p.media_type === 'VIDEO', link: safeLink(p.permalink) });
  }

  const finals = games.filter((g) => g.status === 'final' && g.date >= weekStart && g.date <= end && g.homeScore + g.awayScore > 0);
  if (finals.length) {
    const margin = (g: Game) => Math.abs(g.homeScore - g.awayScore);
    const total = (g: Game) => g.homeScore + g.awayScore;
    const picks: { game: Game; note: string }[] = [];
    const add = (game: Game | undefined, note: string) => {
      if (game && !picks.some((x) => x.game.id === game.id)) picks.push({ game, note });
    };
    add([...finals].sort((a, b) => margin(a) - margin(b))[0], 'Closest game');
    add([...finals].sort((a, b) => total(b) - total(a))[0], 'Most points');
    add([...finals].sort((a, b) => margin(b) - margin(a))[0], 'Biggest win');
    slides.push({ kind: 'scores', key: 'scores', played: finals.length, games: picks });

    // Player names: adult divisions only, and never someone who is hidden.
    let best: Extract<Slide, { kind: 'scorer' }> | null = null;
    for (const g of finals) {
      if (g.youth || !isAdultDivision(g.division)) continue;
      for (const [team, against, roster] of [[g.home, g.away, g.homePlayers], [g.away, g.home, g.awayPlayers]] as const) {
        for (const p of roster) {
          if (p.hidden || p.name === 'Unknown' || p.pts <= (best?.pts ?? 0)) continue;
          best = { kind: 'scorer', key: 'scorer', name: p.name, team, pts: p.pts, against };
        }
      }
    }
    if (best) slides.push(best);

    // Who led each division that played, as things stood at the end of the week.
    const rows = Array.from(new Set(finals.filter((g) => !g.isPlayoff).map((g) => `${g.season}|${g.division}`)))
      .map((k) => {
        const [season, division] = k.split('|');
        const top = buildStandings(games.filter((g) => g.season === season && g.division === division && g.date <= end))[0];
        return top && top.w ? { division, team: top.team, record: `${top.w}-${top.l}` } : null;
      })
      .filter((r): r is { division: string; team: string; record: string } => !!r)
      .sort((a, b) => a.division.localeCompare(b.division, undefined, { numeric: true }))
      .slice(0, 8);
    if (rows.length) slides.push({ kind: 'leaders', key: 'leaders', rows });
  }

  slides.push({ kind: 'end', key: 'end' });
  return slides;
}
