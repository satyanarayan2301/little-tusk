// Weather drawn over any region's scene, in the same paper style:
// rain strips and puddle ripples, paper snowflakes and snow on the ground,
// blowing leaves and wind gusts.
//
// "back" sits behind the calf (sky tint, clouds, puddles, snow on the ground);
// "front" sits in front of it (falling rain and snow, leaves).

import { memo, useMemo } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { css } from "react-native-reanimated";
import { SvgXml } from "react-native-svg";
import type { Weather } from "../domain/model";
import { GUST_XML, cloudXml, leafXml, snowGroundXml } from "./sceneryArt";

interface Props {
  weather: Weather;
  width: number;
  height: number;
  layer: "back" | "front";
}

/** Small seeded random generator so particles land in the same places every render. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

const anim = (name: unknown, seconds: number, delay: number, timing = "linear"): ViewStyle =>
  ({ animationName: name, animationDuration: seconds + "s", animationDelay: delay + "s", animationIterationCount: "infinite", animationTimingFunction: timing }) as ViewStyle;

// ---------- Rain ----------
function Rain({ width, height }: { width: number; height: number }) {
  const drops = useMemo(() => {
    const r = rng(7);
    return Array.from({ length: 44 }, () => ({ x: r() * (width + 60), len: 12 + r() * 10, dur: 0.6 + r() * 0.35, delay: r() * 1.2 }));
  }, [width]);
  const fall = useMemo(() => css.keyframes({
    from: { transform: [{ translateX: 0 }, { translateY: -40 }, { rotate: "12deg" }] },
    to: { transform: [{ translateX: -height * 0.21 }, { translateY: height + 20 }, { rotate: "12deg" }] },
  }), [height]);
  return (
    <>
      {drops.map((d, i) => (
        <Animated.View key={i} style={[styles.drop, { left: d.x, height: d.len, opacity: 0 }, anim(fall, d.dur, d.delay), { opacity: 0.85 }]} />
      ))}
    </>
  );
}

const ripple = css.keyframes({
  "0%": { transform: [{ scale: 0.2 }], opacity: 0.8 },
  "100%": { transform: [{ scale: 1.5 }], opacity: 0 },
});
function Puddles({ width }: { width: number }) {
  const spots = useMemo(() => {
    const r = rng(11);
    return Array.from({ length: 7 }, () => ({ x: r() * (width - 40), y: 6 + r() * 46, dur: 1.2 + r() * 0.8, delay: r() * 1.6 }));
  }, [width]);
  return (
    <>
      {spots.map((p, i) => <Animated.View key={i} style={[styles.ripple, { left: p.x, bottom: p.y, opacity: 0 }, anim(ripple, p.dur, p.delay, "ease-out")]} />)}
    </>
  );
}

// ---------- Snow ----------
function Snow({ width, height }: { width: number; height: number }) {
  const flakes = useMemo(() => {
    const r = rng(23);
    return Array.from({ length: 36 }, () => ({ x: r() * width, size: 4 + r() * 6, dur: 6 + r() * 6, delay: r() * 7, sway: 10 + r() * 18 }));
  }, [width]);
  const kfs = useMemo(() => flakes.map((f) => css.keyframes({
    "0%": { transform: [{ translateX: 0 }, { translateY: -20 }] },
    "25%": { transform: [{ translateX: f.sway }, { translateY: height * 0.25 }] },
    "50%": { transform: [{ translateX: 0 }, { translateY: height * 0.5 }] },
    "75%": { transform: [{ translateX: -f.sway }, { translateY: height * 0.75 }] },
    "100%": { transform: [{ translateX: 0 }, { translateY: height + 20 }] },
  })), [flakes, height]);
  return (
    <>
      {flakes.map((f, i) => (
        <Animated.View key={i} style={[styles.flake, { left: f.x, width: f.size, height: f.size, borderRadius: f.size / 2 }, anim(kfs[i], f.dur, f.delay)]} />
      ))}
    </>
  );
}

// ---------- Wind ----------
const LEAF_COLORS = ["#6fae5e", "#e0a03a", "#d9733f", "#9cc06a"];
function Leaves({ width, height }: { width: number; height: number }) {
  const leaves = useMemo(() => {
    const r = rng(31);
    return Array.from({ length: 10 }, (_, i) => ({ y: height * (0.15 + r() * 0.7), dur: 2.6 + r() * 2.2, delay: r() * 4, color: LEAF_COLORS[i % LEAF_COLORS.length], lift: 20 + r() * 40 }));
  }, [height]);
  const kfs = useMemo(() => leaves.map((l) => css.keyframes({
    "0%": { transform: [{ translateX: width + 30 }, { translateY: 0 }, { rotate: "0deg" }] },
    "50%": { transform: [{ translateX: width / 2 }, { translateY: -l.lift }, { rotate: "200deg" }] },
    "100%": { transform: [{ translateX: -40 }, { translateY: l.lift / 2 }, { rotate: "420deg" }] },
  })), [leaves, width]);
  return (
    <>
      {leaves.map((l, i) => (
        <Animated.View key={i} style={[{ position: "absolute", left: 0, top: l.y }, anim(kfs[i], l.dur, l.delay)]}>
          <SvgXml xml={leafXml(l.color)} width={26} height={16} />
        </Animated.View>
      ))}
    </>
  );
}

function Gusts({ width, height }: { width: number; height: number }) {
  const gusts = useMemo(() => {
    const r = rng(41);
    return Array.from({ length: 5 }, () => ({ y: height * (0.12 + r() * 0.55), dur: 2.4 + r() * 1.4, delay: r() * 3 }));
  }, [height]);
  const kf = useMemo(() => css.keyframes({
    "0%": { transform: [{ translateX: width }], opacity: 0 },
    "20%": { opacity: 0.9 },
    "80%": { opacity: 0.9 },
    "100%": { transform: [{ translateX: -120 }], opacity: 0 },
  }), [width]);
  return (
    <>
      {gusts.map((g, i) => (
        <Animated.View key={i} style={[{ position: "absolute", left: 0, top: g.y, opacity: 0 }, anim(kf, g.dur, g.delay, "ease-in-out")]}>
          <SvgXml xml={GUST_XML} width={110} height={24} />
        </Animated.View>
      ))}
    </>
  );
}

// ---------- Clouds ----------
const drift = (width: number) => css.keyframes({ from: { transform: [{ translateX: -150 }] }, to: { transform: [{ translateX: width + 20 }] } });
function Clouds({ width, color, count, seconds }: { width: number; color: string; count: number; seconds: number }) {
  const kf = useMemo(() => drift(width), [width]);
  const xml = useMemo(() => cloudXml(color), [color]);
  return (
    <>
      {Array.from({ length: count }, (_, i) => (
        <Animated.View key={i} style={[{ position: "absolute", left: 0, top: 10 + (i % 3) * 34 }, anim(kf, seconds + i * 7, -i * (seconds / count))]}>
          <SvgXml xml={xml} width={124 * (1.3 - (i % 3) * 0.2)} height={44 * (1.3 - (i % 3) * 0.2)} />
        </Animated.View>
      ))}
    </>
  );
}

// ---------- Layers ----------
function WeatherImpl({ weather, width, height, layer }: Props) {
  if (weather === "clear") return null;
  if (layer === "back") {
    return (
      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        {weather === "rainy" && (
          <>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(70,92,125,0.22)" }]} />
            <Clouds width={width} color="#b6c0cc" count={4} seconds={30} />
            <Puddles width={width} />
          </>
        )}
        {weather === "snowy" && (
          <>
            <View style={[StyleSheet.absoluteFill, { backgroundColor: "rgba(232,240,250,0.38)" }]} />
            <Clouds width={width} color="#f3f6fa" count={3} seconds={50} />
            <View style={{ position: "absolute", left: 0, right: 0, bottom: 0 }}>
              <SvgXml xml={snowGroundXml(Math.ceil(width))} width={Math.ceil(width)} height={40} />
            </View>
          </>
        )}
        {weather === "windy" && (
          <>
            <Clouds width={width} color="#fffaf0" count={3} seconds={14} />
            <Gusts width={width} height={height} />
          </>
        )}
      </View>
    );
  }
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {weather === "rainy" && <Rain width={width} height={height} />}
      {weather === "snowy" && <Snow width={width} height={height} />}
      {weather === "windy" && <Leaves width={width} height={height} />}
    </View>
  );
}

export const WeatherLayer = memo(WeatherImpl);

const styles = StyleSheet.create({
  drop: { position: "absolute", top: 0, width: 2.5, borderRadius: 2, backgroundColor: "#a9d4ef", boxShadow: "0px 1px 1px rgba(40,60,90,0.25)" },
  ripple: { position: "absolute", width: 34, height: 10, borderRadius: 17, borderWidth: 2, borderColor: "rgba(255,255,255,0.75)" },
  flake: { position: "absolute", top: 0, backgroundColor: "#ffffff", boxShadow: "0px 1px 2px rgba(90,100,120,0.35)" },
});
