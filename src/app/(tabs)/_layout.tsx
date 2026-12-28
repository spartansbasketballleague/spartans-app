import { Tabs } from 'expo-router';
import React from 'react';
import { ColorValue, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from '@/components/Icon';
import { color, font } from '@/theme';

const tab = (title: string, icon: IconName, lines?: string) => ({
  title,
  tabBarIcon: ({ color: c }: { color: unknown }) => <Icon name={icon} color={String(c)} size={22} />,
  // Long names get a two-line label instead of being cut off with "…".
  ...(lines
    ? {
        tabBarLabel: ({ color: c }: { color: ColorValue }) => (
          <Text style={{ color: c, fontFamily: font.label, fontSize: 10, lineHeight: 11, letterSpacing: 0.6, textTransform: 'uppercase', textAlign: 'center' }}>{lines}</Text>
        ),
      }
    : {}),
});

// Bottom bar, in the order the league asked for:
// Home · Stats & Standings · Favorites · Watch · My Account.
// The full Scores screen is reached from Home ("Full schedule" / "All scores").
export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: color.orange,
        tabBarInactiveTintColor: '#8C877F',
        tabBarStyle: { backgroundColor: color.ink, borderTopColor: color.ink, height: 68 + insets.bottom, paddingTop: 4, paddingBottom: insets.bottom + 4 },
        tabBarLabelStyle: { fontFamily: font.label, fontSize: 10, lineHeight: 13, letterSpacing: 0.6, textTransform: 'uppercase', textAlign: 'center' },
      }}
    >
      <Tabs.Screen name="index" options={tab('Home', 'home')} />
      <Tabs.Screen name="stats" options={tab('Stats & Standings', 'stats', 'Stats &\nStandings')} />
      <Tabs.Screen name="favorites" options={tab('Favorites', 'star')} />
      <Tabs.Screen name="watch" options={tab('Watch', 'watch')} />
      <Tabs.Screen name="me" options={tab('My Account', 'more')} />
      <Tabs.Screen name="scores" options={{ href: null }} />
    </Tabs>
  );
}
