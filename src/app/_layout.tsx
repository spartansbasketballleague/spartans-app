import { Anton_400Regular } from '@expo-google-fonts/anton';
import { BarlowCondensed_500Medium, BarlowCondensed_600SemiBold, BarlowCondensed_700Bold } from '@expo-google-fonts/barlow-condensed';
import { Oswald_400Regular, Oswald_600SemiBold } from '@expo-google-fonts/oswald';
import { useFonts } from 'expo-font';
import * as Notifications from 'expo-notifications';
import { Stack, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import React, { useEffect, useMemo } from 'react';
import { Platform } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AccountProvider, useAccount } from '@/data/account';
import { DataProvider, useGames } from '@/data/games';
import { gameLog } from '@/lib/players';
import { registerPush } from '@/lib/push';
import { ensurePermission, syncReminders } from '@/lib/reminders';
import { color } from '@/theme';

SplashScreen.preventAutoHideAsync().catch(() => {});

// Keeps phone reminders in step with the schedule and the teams followed.
function ReminderSync() {
  const { games } = useGames();
  const { favTeams, favPlayers, session, myPid } = useAccount();
  // Remind for followed teams plus the current team of every favorite player.
  const teams = useMemo(() => {
    const out = [...favTeams];
    for (const pid of favPlayers) {
      const last = gameLog(games, pid)[0];
      if (last && !out.some((t) => t.toLowerCase() === last.team.toLowerCase())) out.push(last.team);
    }
    return out;
  }, [games, favTeams, favPlayers]);
  useEffect(() => {
    syncReminders(games, teams).catch(() => {});
  }, [games, teams]);

  // Live / final / "your stats are in" alerts come from the server.
  const teamsKey = teams.join('|');
  useEffect(() => {
    (async () => {
      // Ask once, the first time there's something to alert about: a followed
      // team or player (reminders, live, finals) or a linked player profile
      // ("your stats are in"). Before this, the app never asked at all.
      if (myPid != null || teamsKey) await ensurePermission();
      await registerPush(teamsKey ? teamsKey.split('|') : []);
    })().catch(() => {});
  }, [teamsKey, session?.user.id, myPid]);

  // Tapping a notification opens the game (or the player's stats).
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = Notifications.addNotificationResponseReceivedListener((r) => {
      const data = r.notification.request.content.data ?? {};
      // "Your stats are in" opens the player's page; everything else opens the game.
      if (typeof data.pid === 'number') router.push(`/player/${data.pid}`);
      else if (typeof data.gameId === 'string') router.push(`/game/${data.gameId}`);
    });
    return () => sub.remove();
  }, []);
  return null;
}

export default function RootLayout() {
  const [loaded] = useFonts({
    Anton_400Regular,
    Oswald_400Regular,
    Oswald_600SemiBold,
    BarlowCondensed_500Medium,
    BarlowCondensed_600SemiBold,
    BarlowCondensed_700Bold,
  });

  useEffect(() => {
    if (loaded) SplashScreen.hideAsync().catch(() => {});
  }, [loaded]);

  if (!loaded) return null;

  return (
    <SafeAreaProvider>
      <DataProvider>
        <AccountProvider>
          <ReminderSync />
          <StatusBar style="light" />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="sign-in" options={{ presentation: 'modal' }} />
            <Stack.Screen name="account" />
            <Stack.Screen name="wrapped" options={{ presentation: 'fullScreenModal', animation: 'fade', contentStyle: { backgroundColor: color.ink } }} />
          </Stack>
        </AccountProvider>
      </DataProvider>
    </SafeAreaProvider>
  );
}
