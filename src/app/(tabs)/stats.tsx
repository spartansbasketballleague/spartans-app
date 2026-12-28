import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StandingsView } from '@/components/league/StandingsView';
import { StatsView } from '@/components/league/StatsView';
import { TopBar } from '@/components/ui';
import { color, font, space } from '@/theme';

// "Stats & Standings" tab: one tab, two views.
type View_ = 'standings' | 'stats';

export default function StatsAndStandings() {
  const [view, setView] = useState<View_>('standings');
  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <TopBar />
      <View style={s.switch} accessibilityRole="tablist">
        {(['standings', 'stats'] as const).map((k) => {
          const on = view === k;
          return (
            <Pressable key={k} onPress={() => setView(k)} style={[s.opt, on && s.optOn]} accessibilityRole="tab" accessibilityState={{ selected: on }}>
              <Text style={[s.optText, on && s.optTextOn]}>{k === 'standings' ? 'Standings' : 'Player stats'}</Text>
            </Pressable>
          );
        })}
      </View>
      {view === 'standings' ? <StandingsView /> : <StatsView />}
    </View>
  );
}

const s = StyleSheet.create({
  switch: { flexDirection: 'row', backgroundColor: color.ink, paddingHorizontal: space(4), paddingBottom: space(3), gap: space(2) },
  opt: { flex: 1, alignItems: 'center', paddingVertical: space(2.5), borderWidth: 2, borderColor: '#3A3A3A' },
  optOn: { backgroundColor: color.orange, borderColor: color.orange },
  optText: { fontFamily: font.label, fontSize: 13, letterSpacing: 1, color: '#BDB7AE', textTransform: 'uppercase' },
  optTextOn: { color: color.ink },
});
