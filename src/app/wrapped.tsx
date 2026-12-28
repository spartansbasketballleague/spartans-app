import { Image } from 'expo-image';
import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing, Linking, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Empty, Loading } from '@/components/ui';
import { SOCIALS } from '@/config';
import { useWrapped } from '@/data/wrapped';
import { Slide } from '@/lib/wrapped';
import { color, font, space } from '@/theme';

const SLIDE_MS = 5500;
const INSTAGRAM = SOCIALS.find((x) => x.key === 'instagram')!;

const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

export default function WrappedScreen() {
  const insets = useSafeAreaInsets();
  const { wrapped, isLoading } = useWrapped();
  const slides = wrapped?.slides ?? [];
  const [index, setIndex] = useState(0);
  const [held, setHeld] = useState(false);
  const [loadedKey, setLoadedKey] = useState<string | null>(null);
  const [progress] = useState(() => new Animated.Value(0));
  const at = useRef(0); // how far through this slide we are, so a pause can resume
  const heldAt = useRef(0);

  const count = slides.length;
  const i = Math.min(index, Math.max(0, count - 1));
  const slide: Slide | undefined = slides[i];
  const ready = !!slide && (slide.kind !== 'post' || loadedKey === slide.key);

  const go = useCallback(
    (to: number) => {
      at.current = 0;
      progress.setValue(0);
      setIndex(Math.max(0, Math.min(count - 1, to)));
    },
    [count, progress],
  );

  // Fill the bar, then move on. Waits for the picture; holds while pressed; the
  // last slide stays up until it is closed.
  useEffect(() => {
    if (!ready || held) return;
    const id = progress.addListener(({ value }) => { at.current = value; });
    const run = Animated.timing(progress, { toValue: 1, duration: SLIDE_MS * (1 - at.current), easing: Easing.linear, useNativeDriver: false });
    run.start(({ finished }) => {
      if (finished && i < count - 1) go(i + 1);
    });
    return () => {
      run.stop();
      progress.removeListener(id);
    };
  }, [ready, held, i, count, go, progress]);

  // Fetch the next picture early so slides change without a gap.
  const next = slides[i + 1];
  const nextImage = next?.kind === 'post' ? next.image : null;
  useEffect(() => {
    if (nextImage) Image.prefetch(nextImage).catch(() => {});
  }, [nextImage]);

  if (!slide) {
    return (
      <View style={[s.screen, { backgroundColor: color.paper, paddingTop: insets.top }]}>
        {isLoading ? <Loading /> : <Empty title="No Wrapped yet" body="Check back after the weekend." />}
        <Button label="Close" onPress={close} style={{ margin: space(4), marginBottom: insets.bottom + space(4) }} />
      </View>
    );
  }

  // A long press only pauses; a quick tap changes slide.
  const tap = (step: number) => () => {
    if (Date.now() - heldAt.current < 250) go(i + step);
  };
  const press = {
    onPressIn: () => { heldAt.current = Date.now(); setHeld(true); },
    onPressOut: () => setHeld(false),
  };

  return (
    <View style={s.screen}>
      <StatusBar style="light" />
      <SlideView slide={slide} onReady={() => setLoadedKey(slide.key)} top={insets.top + space(14)} bottom={insets.bottom + space(6)} />

      <View style={[StyleSheet.absoluteFill, { flexDirection: 'row' }]} pointerEvents="box-none">
        <Pressable style={{ flex: 1 }} {...press} onPress={tap(-1)} accessibilityRole="button" accessibilityLabel="Previous slide" />
        <Pressable style={{ flex: 2 }} {...press} onPress={tap(1)} accessibilityRole="button" accessibilityLabel="Next slide" />
      </View>

      <View style={[s.top, { paddingTop: insets.top + space(2) }]} pointerEvents="box-none">
        <View style={s.bars} accessibilityLabel={`Slide ${i + 1} of ${count}`}>
          {slides.map((x, n) => (
            <View key={x.key} style={s.bar}>
              <Animated.View
                style={[s.fill, { width: n < i ? '100%' : n > i ? '0%' : progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }) }]}
              />
            </View>
          ))}
        </View>
        <Pressable onPress={close} hitSlop={14} style={s.close} accessibilityRole="button" accessibilityLabel="Close">
          <Text style={s.closeText}>Close</Text>
        </Pressable>
      </View>

      {slide.kind === 'post' && slide.link ? (
        <Pressable onPress={() => Linking.openURL(slide.link!).catch(() => {})} hitSlop={10} style={[s.link, { bottom: insets.bottom + space(5) }]} accessibilityRole="link">
          <Text style={s.linkText}>{slide.video ? 'Watch on Instagram' : 'See on Instagram'}</Text>
        </Pressable>
      ) : null}
      {slide.kind === 'end' ? (
        <View style={[s.endButtons, { bottom: insets.bottom + space(6) }]}>
          <Button label={`Follow ${INSTAGRAM.handle}`} onPress={() => Linking.openURL(INSTAGRAM.url).catch(() => {})} />
          <Button label="Watch again" kind="line" onPress={() => go(0)} style={{ borderColor: color.paper, backgroundColor: color.paper }} />
        </View>
      ) : null}
    </View>
  );
}

function SlideView({ slide, onReady, top, bottom }: { slide: Slide; onReady: () => void; top: number; bottom: number }) {
  const pad = { paddingTop: top, paddingBottom: bottom };
  switch (slide.kind) {
    case 'cover':
      return (
        <View style={[s.slide, pad, { backgroundColor: color.orange }]}>
          <Text style={[s.kicker, { color: color.ink }]}>{slide.range}</Text>
          <Text style={s.huge}>Spartans Wrapped</Text>
          <Text style={[s.lead, { color: color.ink }]}>Your week in Spartans basketball.</Text>
        </View>
      );
    case 'post':
      return (
        <View style={s.post}>
          {/* The same picture, blurred, fills the space around square posts. */}
          <Image source={{ uri: slide.image }} style={[StyleSheet.absoluteFill, { opacity: 0.45 }]} contentFit="cover" blurRadius={30} />
          <Image
            key={slide.key}
            source={{ uri: slide.image }}
            style={{ flex: 1, marginTop: top }}
            contentFit="contain"
            onLoad={onReady}
            onError={onReady}
            accessibilityLabel={slide.caption || 'Instagram post'}
          />
          <View style={[s.captionBox, { paddingBottom: bottom + (slide.link ? space(9) : 0) }]}>
            {slide.caption ? <Text style={s.caption} numberOfLines={5}>{slide.caption}</Text> : null}
          </View>
        </View>
      );
    case 'scores':
      return (
        <View style={[s.slide, pad]}>
          <Text style={s.kicker}>This week</Text>
          <Text style={s.huge}>{`${slide.played} ${slide.played === 1 ? 'game' : 'games'}`}</Text>
          {slide.games.map(({ game: g, note }) => (
            <View key={g.id} style={s.game}>
              <Text style={s.note}>{`${note}  ·  ${g.division}`}</Text>
              <ScoreLine team={g.away} score={g.awayScore} won={g.awayScore >= g.homeScore} />
              <ScoreLine team={g.home} score={g.homeScore} won={g.homeScore >= g.awayScore} />
            </View>
          ))}
        </View>
      );
    case 'scorer':
      return (
        <View style={[s.slide, pad, { backgroundColor: color.orange }]}>
          <Text style={[s.kicker, { color: color.ink }]}>Top scorer</Text>
          <Text style={s.points}>{slide.pts}</Text>
          <Text style={s.big}>{slide.name}</Text>
          <Text style={[s.lead, { color: color.ink }]}>{`${slide.team}, against ${slide.against}`}</Text>
        </View>
      );
    case 'leaders':
      return (
        <View style={[s.slide, pad]}>
          <Text style={s.kicker}>On top</Text>
          <Text style={s.big}>First place</Text>
          {slide.rows.map((r) => (
            <View key={r.division} style={s.leader}>
              <View style={{ flex: 1 }}>
                <Text style={s.note}>{r.division}</Text>
                <Text style={s.team} numberOfLines={1}>{r.team}</Text>
              </View>
              <Text style={s.score}>{r.record}</Text>
            </View>
          ))}
        </View>
      );
    case 'end':
      return (
        <View style={[s.slide, pad, { justifyContent: 'center' }]}>
          <Text style={s.huge}>{"That's a wrap"}</Text>
          <Text style={s.lead}>A new one lands every week.</Text>
        </View>
      );
  }
}

function ScoreLine({ team, score, won }: { team: string; score: number; won: boolean }) {
  return (
    <View style={s.scoreLine}>
      <Text style={[s.team, !won && s.dim]} numberOfLines={1}>{team}</Text>
      <Text style={[s.score, !won && s.dim]}>{score}</Text>
    </View>
  );
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.ink },
  slide: { flex: 1, backgroundColor: color.ink, paddingHorizontal: space(6), justifyContent: 'center' },
  post: { flex: 1, backgroundColor: color.ink },
  top: { position: 'absolute', top: 0, left: 0, right: 0, paddingHorizontal: space(3) },
  bars: { flexDirection: 'row', gap: 3 },
  bar: { flex: 1, height: 3, backgroundColor: 'rgba(255,255,255,0.35)' },
  fill: { height: 3, backgroundColor: color.paper },
  close: { alignSelf: 'flex-end', paddingVertical: space(2), paddingHorizontal: space(2), marginTop: space(1), backgroundColor: 'rgba(17,17,17,0.55)' },
  closeText: { fontFamily: font.label, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: color.paper },
  kicker: { fontFamily: font.label, fontSize: 15, letterSpacing: 2, textTransform: 'uppercase', color: color.orange },
  huge: { fontFamily: font.display, fontSize: 58, lineHeight: 70, textTransform: 'uppercase', color: color.paper, marginTop: space(2) },
  big: { fontFamily: font.display, fontSize: 38, lineHeight: 48, textTransform: 'uppercase', color: color.paper, marginTop: space(1) },
  points: { fontFamily: font.display, fontSize: 140, lineHeight: 168, color: color.paper },
  lead: { fontFamily: font.bodyBold, fontSize: 21, color: '#CFCAC2', marginTop: space(3) },
  game: { marginTop: space(5), paddingTop: space(3), borderTopWidth: 1, borderTopColor: color.ruleDark },
  note: { fontFamily: font.label, fontSize: 12, letterSpacing: 1, textTransform: 'uppercase', color: color.orange },
  scoreLine: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  team: { flex: 1, fontFamily: font.bodyBold, fontSize: 21, color: color.paper, paddingRight: space(3) },
  score: { fontFamily: font.display, fontSize: 24, color: color.paper, fontVariant: ['tabular-nums'] },
  dim: { color: '#9A958E' },
  leader: { flexDirection: 'row', alignItems: 'center', paddingVertical: space(2), borderBottomWidth: 1, borderBottomColor: color.ruleDark },
  captionBox: { paddingHorizontal: space(5), paddingTop: space(4), backgroundColor: 'rgba(17,17,17,0.72)' },
  caption: { fontFamily: font.bodyBold, fontSize: 19, lineHeight: 25, color: color.paper },
  link: { position: 'absolute', left: space(5), paddingVertical: space(1) },
  linkText: { fontFamily: font.label, fontSize: 13, letterSpacing: 1, textTransform: 'uppercase', color: color.orange },
  endButtons: { position: 'absolute', left: space(6), right: space(6), gap: space(3) },
});
