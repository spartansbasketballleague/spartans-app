import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { supabase } from './supabase';

// Server push (sent by the game-push function in Supabase):
//   - "LIVE" when a followed team's game tips off
//   - "Your stats are in" for a linked player when their game ends
//   - the final score for followed teams
// The phone's Expo push token is saved with the teams it follows. Signed in,
// it is also linked to the account, which is how stats alerts find a player.

let cached: string | null = null;

async function token(): Promise<string | null> {
  if (cached) return cached;
  if (Platform.OS === 'web' || !Device.isDevice) return null;
  const perm = await Notifications.getPermissionsAsync();
  if (!perm.granted) return null;
  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync('live', {
      name: 'Live games and stats',
      importance: Notifications.AndroidImportance.HIGH,
      lightColor: '#F26522',
    });
  }
  const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
  if (!projectId) return null;
  cached = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  return cached;
}

// Call whenever the followed teams or the signed-in account change.
export async function registerPush(follows: string[]) {
  const t = await token();
  if (!t) return false;
  const { error } = await supabase.rpc('register_push', { p_token: t, p_platform: Platform.OS, p_follows: follows });
  return !error;
}

// On sign-out: stop sending this account's stats alerts to this phone.
export async function unlinkPush() {
  const t = await token().catch(() => null);
  if (!t) return;
  await supabase.rpc('unlink_push', { p_token: t });
}
