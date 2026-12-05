// The scene behind the calf: sky, sun, drifting clouds, three parallax paper
// layers that scroll while walking, and a landmark that slides in and out.

import { memo, useEffect, useMemo, useState } from "react";
import { StyleSheet, Text, View, type ViewStyle } from "react-native";
import Animated, { css, Easing, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import type { RegionId } from "../domain/content";
import { CLOUD_XML, MOON_XML, STOP_SKY, SUN_XML, sceneFor, type LayerArt } from "./sceneryArt";

const scroll = (tile: number) => css.keyframes({ from: { transform: [{ translateX: 0 }] }, to: { transform: [{ translateX: -tile }] } });

/** One repeating strip. Draws enough copies to cover the width plus one tile. */
const Strip = memo(function Strip({ art, width, bottom, seconds, running }: { art: LayerArt; width: number; bottom: number; seconds: number; running: boolean }) {
  const copies = Math.ceil(width / art.w) + 1;
  const kf = useMemo(() => scroll(art.w), [art.w]);
  return (
    <Animated.View
      pointerEvents="none"
      style={[
        { position: "absolute", left: 0, bottom, height: art.h, width: art.w * copies, flexDirection: "row" },
        {
          animationName: kf, animationDuration: `${seconds}s`, animationIterationCount: "infinite",
          animationTimingFunction: "linear", animationPlayState: running ? "running" : "paused",
        } as ViewStyle,
      ]}
    >
      {Array.from({ length: copies }, (_, i) => <SvgXml key={i} xml={art.xml} width={art.w} height={art.h} />)}
    </Animated.View>
  );
});

const drift = css.keyframes({ from: { transform: [{ translateX: -160 }] }, to: { transform: [{ translateX: 460 }] } });

function Cloud({ top, scale, seconds, delay }: { top: number; scale: number; seconds: number; delay: number }) {
  return (
    <Animated.View
      pointerEvents="none"
      style={[{ position: "absolute", left: 0, top }, {
        animationName: drift, animationDuration: `${seconds}s`, animationDelay: `${delay}s`,
        animationIterationCount: "infinite", animationTimingFunction: "linear",
      } as ViewStyle]}
    >
      <SvgXml xml={CLOUD_XML} width={124 * scale} height={44 * scale} />
    </Animated.View>
  );
}

interface Props {
  region: RegionId;
  /** The landmark the calf is at; landmarks can have their own scenery. */
  stopId: string;
  sky: string;
  width: number;
  walking: boolean;
  /** Landmark emoji to show, or null to send it away. */
  landmark: string | null;
}

export function Scenery({ region, stopId, sky, width, walking, landmark }: Props) {
  const art = useMemo(() => sceneFor(region, stopId), [region, stopId]);
  const special = STOP_SKY[stopId];
  return (
    <View style={[StyleSheet.absoluteFill, { backgroundColor: special?.sky ?? sky }]} pointerEvents="none">
      <View style={{ position: "absolute", right: 18, top: 22 }}>
        <SvgXml xml={special?.night ? MOON_XML : SUN_XML} width={108} height={108} />
      </View>
      <Cloud top={40} scale={1} seconds={40} delay={0} />
      <Cloud top={104} scale={0.7} seconds={55} delay={-20} />
      <Strip art={art.far} width={width} bottom={70} seconds={60} running={walking} />
      <Strip art={art.mid} width={width} bottom={56} seconds={22} running={walking} />
      <Landmark emoji={landmark} width={width} />
      <Strip art={art.ground} width={width} bottom={0} seconds={9} running={walking} />
    </View>
  );
}

/** Slides in from the right; when cleared, scrolls off to the left as the calf walks on. */
function Landmark({ emoji, width }: { emoji: string | null; width: number }) {
  const x = useSharedValue(width + 140);
  // Keep showing the last emoji while it slides away.
  const [shown, setShown] = useState(emoji);
  if (emoji && emoji !== shown) setShown(emoji);
  useEffect(() => {
    if (emoji) {
      x.value = width + 140;
      x.value = withTiming(width - 86, { duration: 2200, easing: Easing.bezier(0.2, 0.7, 0.2, 1) });
    } else {
      x.value = withTiming(-140, { duration: 4000, easing: Easing.linear });
    }
  }, [emoji, width, x]);
  const style = useAnimatedStyle(() => ({ transform: [{ translateX: x.value }] }));
  return (
    <Animated.View style={[{ position: "absolute", left: 0, bottom: 58 }, style]} pointerEvents="none">
      <Text style={styles.landmark}>{shown ?? ""}</Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  landmark: { fontSize: 58, lineHeight: 70, textShadowColor: "rgba(90,59,28,0.4)", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 4 },
});
