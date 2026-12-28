import { Image } from 'expo-image';
import { router } from 'expo-router';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useWrapped } from '@/data/wrapped';
import { weekRange } from '@/lib/wrapped';
import { color, font, space } from '@/theme';

export function WrappedCard() {
  const { wrapped } = useWrapped();
  if (!wrapped) return null;
  const covers = wrapped.slides.flatMap((s) => (s.kind === 'post' ? [s.image] : [])).slice(-3);
  return (
    <Pressable
      onPress={() => router.push('/wrapped')}
      style={({ pressed }) => [s.card, pressed && { opacity: 0.85 }]}
      accessibilityRole="button"
      accessibilityLabel={`Spartans Wrapped, ${weekRange(wrapped.week)}. Watch the slideshow.`}
    >
      <View style={{ flex: 1 }}>
        <Text style={s.kicker}>{weekRange(wrapped.week)}</Text>
        <Text style={s.title}>Spartans Wrapped</Text>
        <Text style={s.body}>See the week in {wrapped.slides.length} slides</Text>
      </View>
      <View style={s.thumbs}>
        {covers.map((uri) => (
          <Image key={uri} source={{ uri }} style={s.thumb} contentFit="cover" />
        ))}
      </View>
    </Pressable>
  );
}

const s = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', gap: space(3), margin: space(4), marginBottom: 0, padding: space(4), backgroundColor: color.ink, borderLeftWidth: 4, borderLeftColor: color.orange },
  kicker: { fontFamily: font.label, fontSize: 12, letterSpacing: 1.5, color: color.orange, textTransform: 'uppercase' },
  title: { fontFamily: font.display, fontSize: 24, color: color.paper, textTransform: 'uppercase', marginTop: 2 },
  body: { fontFamily: font.body, fontSize: 15, color: '#CFCAC2', marginTop: 2 },
  thumbs: { flexDirection: 'row', gap: 4 },
  thumb: { width: 34, height: 60, backgroundColor: color.ruleDark },
});
