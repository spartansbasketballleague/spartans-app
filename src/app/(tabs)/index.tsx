import { router } from 'expo-router';
import React, { useMemo } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ClaimCard } from '@/components/ClaimCard';
import { GameRow } from '@/components/GameRow';
import { Icon } from '@/components/Icon';
import { RegisterCard } from '@/components/RegisterCard';
import { WrappedCard } from '@/components/WrappedCard';
import { LiveDot, OfflineBanner, SectionHead, TopBar } from '@/components/ui';
import { SOCIALS } from '@/config';
import { useAccount } from '@/data/account';
import { useSeason } from '@/data/games';
import { longDate, one, todayISO } from '@/lib/format';
import { Game, teamInGame } from '@/lib/games';
import { openInApp } from '@/lib/links';
import { perGame, playerTotals } from '@/lib/players';
import { color, font, space } from '@/theme';

// Home: the one screen that answers "what's happening in the league right now?"
// Everything here links through to the full Scores / Stats / Watch tabs.

const MAX_ROWS = 4;

function More({ label, to }: { label: string; to: string }) {
  return (
    <Pressable hitSlop={8} onPress={() => router.navigate(to as never)}>
      <Text style={s.more}>{label}  →</Text>
    </Pressable>
  );
}

export default function HomeScreen() {
  const { season, seasonGames, all } = useSeason();
  const { profile, session, favTeams, isFollowing } = useAccount();
  const today = todayISO();

  const live = useMemo(() => seasonGames.filter((g) => g.status === 'live'), [seasonGames]);

  // Next game day that still has games to play (today counts).
  const next = useMemo(() => {
    const upcoming = seasonGames.filter((g) => g.status === 'pregame' && g.date >= today);
    const day = upcoming.map((g) => g.date).sort()[0];
    return day ? { day, games: upcoming.filter((g) => g.date === day).sort((a, b) => a.startsAt - b.startsAt) } : null;
  }, [seasonGames, today]);

  // Most recent day with final scores.
  const results = useMemo(() => {
    const finals = seasonGames.filter((g) => g.status === 'final');
    const day = finals.map((g) => g.date).sort().pop();
    return day ? { day, games: finals.filter((g) => g.date === day).sort((a, b) => b.startsAt - a.startsAt) } : null;
  }, [seasonGames]);

  // Next game for each team the user follows.
  const mine = useMemo(() => {
    if (!favTeams.length) return [];
    const out: Game[] = [];
    for (const t of favTeams) {
      const g = seasonGames
        .filter((x) => x.status !== 'final' && x.status !== 'cancelled' && x.date >= today && teamInGame(x, t))
        .sort((a, b) => a.startsAt - b.startsAt)[0];
      if (g && !out.some((o) => o.id === g.id)) out.push(g);
    }
    return out.sort((a, b) => a.startsAt - b.startsAt).slice(0, 3);
  }, [favTeams, seasonGames, today]);

  // Season scoring leaders (adult divisions only; youth stats never load).
  const leaders = useMemo(() => {
    const rows = playerTotals(seasonGames).filter((p) => p.gp >= 3);
    return rows
      .map((p) => ({ ...p, ppg: p.pts / p.gp }))
      .sort((a, b) => b.ppg - a.ppg)
      .slice(0, 5);
  }, [seasonGames]);

  const first = profile?.first_name?.trim();

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <TopBar />
      <OfflineBanner updatedAt={all.updatedAt} />
      <ScrollView
        style={{ flex: 1 }}
        refreshControl={<RefreshControl refreshing={all.isRefreshing} onRefresh={all.refresh} tintColor={color.orange} />}
      >
        <View style={s.hero}>
          <Text style={s.kicker}>{season ? `${season.label} season` : 'Spartans Basketball League'}</Text>
          <Text style={s.title}>{first ? `What's up, ${first}` : 'Long Island hoops'}</Text>
          <Text style={s.sub}>
            {live.length
              ? `${live.length} game${live.length > 1 ? 's' : ''} live right now.`
              : next
                ? `Next games ${next.day === today ? 'today' : longDate(next.day)}.`
                : 'Scores, stats and standings for every Spartans league.'}
          </Text>
          {!session && (
            <Pressable onPress={() => router.push('/sign-in')} style={s.heroBtn} accessibilityRole="button">
              <Text style={s.heroBtnText}>Sign in to follow your team</Text>
            </Pressable>
          )}
        </View>

        {live.length > 0 && (
          <View>
            <SectionHead right={<LiveDot />}>Live now</SectionHead>
            {live.slice(0, MAX_ROWS).map((g) => (
              <GameRow key={g.id} game={g} showDivision highlight={isFollowing} />
            ))}
            {live.length > MAX_ROWS && <More label={`All ${live.length} live games`} to="/scores" />}
          </View>
        )}

        <RegisterCard />

        {session ? <ClaimCard /> : null}

        {mine.length > 0 && (
          <View>
            <SectionHead>Your teams</SectionHead>
            {mine.map((g) => (
              <View key={g.id}>
                <Text style={s.when}>{g.date === today ? 'Today' : longDate(g.date)}</Text>
                <GameRow game={g} showDivision highlight={isFollowing} />
              </View>
            ))}
          </View>
        )}

        <WrappedCard />

        {next && (
          <View>
            <SectionHead right={<More label="Full schedule" to="/scores" />}>{next.day === today ? 'Today' : 'Next up'}</SectionHead>
            {next.day !== today && <Text style={s.when}>{longDate(next.day)}</Text>}
            {next.games.slice(0, MAX_ROWS).map((g) => (
              <GameRow key={g.id} game={g} showDivision highlight={isFollowing} />
            ))}
            {next.games.length > MAX_ROWS && <Text style={s.extra}>+ {next.games.length - MAX_ROWS} more that day</Text>}
          </View>
        )}

        {results && (
          <View>
            <SectionHead right={<More label="All scores" to="/scores" />}>Latest results</SectionHead>
            <Text style={s.when}>{longDate(results.day)}</Text>
            {results.games.slice(0, MAX_ROWS).map((g) => (
              <GameRow key={g.id} game={g} showDivision highlight={isFollowing} />
            ))}
            {results.games.length > MAX_ROWS && <Text style={s.extra}>+ {results.games.length - MAX_ROWS} more that day</Text>}
          </View>
        )}

        {leaders.length > 0 && (
          <View>
            <SectionHead right={<More label="All stats" to="/stats" />}>Scoring leaders</SectionHead>
            {leaders.map((p, i) => (
              <Pressable key={p.pid} onPress={() => router.push(`/player/${p.pid}`)} style={s.leader}>
                <Text style={s.rank}>{i + 1}</Text>
                <View style={{ flex: 1 }}>
                  <Text style={s.leaderName} numberOfLines={1}>{p.name}</Text>
                  <Text style={s.leaderTeam} numberOfLines={1}>{p.team}  ·  {p.division}</Text>
                </View>
                <Text style={s.ppg}>{one(perGame(p.pts, p.gp))}</Text>
                <Text style={s.ppgLabel}>PPG</Text>
              </Pressable>
            ))}
          </View>
        )}

        <Pressable onPress={() => router.navigate('/watch')} style={s.watch} accessibilityRole="button">
          <Icon name="watch" color={color.orange} size={28} />
          <View style={{ flex: 1 }}>
            <Text style={s.watchTitle}>Watch games live</Text>
            <Text style={s.watchSub}>Every streamed game on Twitch, right in the app.</Text>
          </View>
          <Icon name="arrow" color={color.paper} size={18} />
        </Pressable>

        <SectionHead>Follow the league</SectionHead>
        <View style={s.socials}>
          {SOCIALS.map((x) => (
            <Pressable key={x.key} onPress={() => openInApp(x.url)} style={s.social} accessibilityRole="link" accessibilityLabel={`${x.label} ${x.handle}`}>
              <Text style={s.socialLabel}>{x.label}</Text>
              <Text style={s.socialHandle} numberOfLines={1}>{x.handle}</Text>
            </Pressable>
          ))}
        </View>
        <View style={{ height: space(10) }} />
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  hero: { backgroundColor: color.ink, paddingHorizontal: space(4), paddingTop: space(5), paddingBottom: space(6), borderBottomWidth: 4, borderBottomColor: color.orange },
  kicker: { fontFamily: font.label, fontSize: 12, letterSpacing: 1.5, color: color.orange, textTransform: 'uppercase' },
  title: { fontFamily: font.display, fontSize: 40, lineHeight: 46, color: color.paper, textTransform: 'uppercase', marginTop: space(1) },
  sub: { fontFamily: font.body, fontSize: 18, color: '#CFCAC2', marginTop: space(1) },
  heroBtn: { alignSelf: 'flex-start', marginTop: space(4), backgroundColor: color.orange, paddingVertical: space(2.5), paddingHorizontal: space(4) },
  heroBtnText: { fontFamily: font.label, fontSize: 13, letterSpacing: 1, color: color.ink, textTransform: 'uppercase' },
  more: { fontFamily: font.label, fontSize: 12, letterSpacing: 1, color: color.orange, textTransform: 'uppercase' },
  when: { fontFamily: font.label, fontSize: 12, letterSpacing: 1, color: color.muted, textTransform: 'uppercase', paddingHorizontal: space(4), paddingTop: space(2) },
  extra: { fontFamily: font.body, fontSize: 15, color: color.muted, paddingHorizontal: space(4), paddingVertical: space(2) },
  leader: { flexDirection: 'row', alignItems: 'center', gap: space(3), paddingHorizontal: space(4), paddingVertical: space(3), borderBottomWidth: 1, borderBottomColor: color.rule },
  rank: { fontFamily: font.display, fontSize: 22, color: color.orange, width: 20 },
  leaderName: { fontFamily: font.bodyBold, fontSize: 18, color: color.ink },
  leaderTeam: { fontFamily: font.body, fontSize: 14, color: color.muted },
  ppg: { fontFamily: font.display, fontSize: 26, color: color.ink },
  ppgLabel: { fontFamily: font.label, fontSize: 10, letterSpacing: 1, color: color.muted, marginLeft: -space(2), alignSelf: 'flex-end', marginBottom: 5 },
  watch: { flexDirection: 'row', alignItems: 'center', gap: space(3), margin: space(4), padding: space(4), backgroundColor: color.ink },
  watchTitle: { fontFamily: font.display, fontSize: 22, color: color.paper, textTransform: 'uppercase' },
  watchSub: { fontFamily: font.body, fontSize: 15, color: '#CFCAC2' },
  socials: { flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: space(4), paddingTop: space(2), gap: space(2) },
  social: { width: '48%', flexGrow: 1, borderWidth: 2, borderColor: color.ink, padding: space(3) },
  socialLabel: { fontFamily: font.label, fontSize: 13, letterSpacing: 1, color: color.ink, textTransform: 'uppercase' },
  socialHandle: { fontFamily: font.body, fontSize: 14, color: color.muted, marginTop: 2 },
});
