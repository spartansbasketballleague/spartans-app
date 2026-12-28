import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { REGISTRATION } from '@/config';
import { todayISO } from '@/lib/format';
import { openInApp } from '@/lib/links';
import { color, font, space } from '@/theme';

export function registrationOpen() {
  return !!REGISTRATION && (!REGISTRATION.closesOn || todayISO() <= REGISTRATION.closesOn);
}

export function RegisterCard() {
  if (!REGISTRATION || !registrationOpen()) return null;
  const r = REGISTRATION;
  return (
    <Pressable
      onPress={() => openInApp(r.url)}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
      accessibilityRole="link"
      accessibilityLabel={`${r.title}. ${r.sub}. Register now.`}
    >
      <View style={{ flex: 1 }}>
        <Text style={s.kicker}>Now open</Text>
        <Text style={s.title}>{r.title}</Text>
        <Text style={s.body}>{r.sub}</Text>
      </View>
      <View style={s.cta}>
        <Text style={s.ctaText}>Register</Text>
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space(3), margin: space(4), marginBottom: 0, padding: space(4), backgroundColor: color.orange },
  kicker: { fontFamily: font.label, fontSize: 12, letterSpacing: 1.5, color: color.ink, textTransform: 'uppercase' },
  title: { fontFamily: font.display, fontSize: 22, color: color.ink, textTransform: 'uppercase', marginTop: 2 },
  body: { fontFamily: font.body, fontSize: 15, color: color.ink, marginTop: 2 },
  cta: { backgroundColor: color.ink, paddingVertical: space(2), paddingHorizontal: space(3) },
  ctaText: { fontFamily: font.label, fontSize: 15, letterSpacing: 1, color: color.paper, textTransform: 'uppercase' },
});
