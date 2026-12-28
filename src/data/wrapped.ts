import { useQuery } from '@tanstack/react-query';
import { useMemo } from 'react';
import { WRAPPED_KEY, useGames } from '@/data/games';
import { supabase } from '@/lib/supabase';
import { WrappedPost, buildSlides, lastFinishedWeek, oldestWeek } from '@/lib/wrapped';

const PREVIEW = process.env.EXPO_PUBLIC_PREVIEW_DATA === '1';

const COLUMNS = 'id,week_start,media_type,media_url,thumbnail_url,caption,permalink,posted_at';

// The newest finished week that has posts. Weeks run Monday to Sunday, so a new
// Wrapped appears each Monday once that week's posts have been collected.
async function fetchPosts(): Promise<WrappedPost[]> {
  if (PREVIEW) {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('./preview-wrapped.json') as WrappedPost[];
  }
  const { data, error } = await supabase
    .from('weekly_wrapped_posts')
    .select(COLUMNS)
    .gte('week_start', oldestWeek())
    .lte('week_start', lastFinishedWeek())
    .order('week_start', { ascending: false })
    .order('posted_at', { ascending: false })
    .limit(60);
  if (error) throw error;
  const rows = (data ?? []) as WrappedPost[];
  return rows.filter((r) => r.week_start === rows[0].week_start);
}

/** Null until there is a Wrapped to show, so the card simply stays hidden. */
export function useWrapped() {
  const { games } = useGames();
  const q = useQuery({ queryKey: WRAPPED_KEY, queryFn: fetchPosts, staleTime: 30 * 60_000, retry: 1 });
  const posts = q.data;
  const wrapped = useMemo(() => {
    if (!posts?.length) return null;
    const week = posts[0].week_start;
    if (!PREVIEW && week < oldestWeek()) return null; // old copy saved on the phone
    const slides = buildSlides(week, posts, games);
    return slides.some((s) => s.kind === 'post') ? { week, slides } : null;
  }, [posts, games]);
  return { wrapped, isLoading: q.isLoading };
}
