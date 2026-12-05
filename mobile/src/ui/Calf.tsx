// The paper baby elephant. Each moving part (legs, tail, ear, trunk, head)
// is its own layer so it can rotate around its joint. Every layer uses the
// same 230×180 drawing space, so joints are given in drawing units.
//
// Paper look without SVG filters: each "cut" piece is drawn twice, first as a
// soft brown shadow shifted down, then in colour on top.

import { memo, useEffect, useState, type ReactElement } from "react";
import { StyleSheet, View, type ViewStyle } from "react-native";
import Animated, { css } from "react-native-reanimated";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import { C } from "./theme";

export type CalfPose = "idle" | "walking" | "sleeping" | "break";
export const VB_W = 230;
export const VB_H = 180;

const BLUE = "#a9b8d0";
const BLUE_DARK = "#8d9db8";
const BELLY = "#bfcadd";
const EAR_IN = "#f4a6b6";
const CHEEK = "#f48fa6";
const EYE = "#2f2a3a";

type Paint = (color: string) => string;
/** Draw a shape as paper: a shadow pass, then the real colours. */
function Cut({ children }: { children: (paint: Paint) => ReactElement }) {
  return (
    <G>
      <G opacity={0.16} transform="translate(0 3.2)">{children(() => C.shadowInk)}</G>
      <G opacity={0.14} transform="translate(0 1.6)">{children(() => C.shadowInk)}</G>
      {children((c) => c)}
    </G>
  );
}

// ---------- Keyframes (ported from styles.css) ----------
const rot = (deg: number) => ({ transform: [{ rotate: `${deg}deg` }] });
const K = {
  earIdle: css.keyframes({ "0%": rot(0), "50%": rot(-6), "100%": rot(0) }),
  trunkIdle: css.keyframes({ "0%": rot(0), "50%": rot(6), "100%": rot(0) }),
  tail: css.keyframes({ "0%": rot(-10), "50%": rot(14), "100%": rot(-10) }),
  stepA: css.keyframes({ "0%": rot(16), "50%": rot(-16), "100%": rot(16) }),
  stepB: css.keyframes({ "0%": rot(-16), "50%": rot(16), "100%": rot(-16) }),
  earWalk: css.keyframes({ "0%": rot(0), "50%": rot(-12), "100%": rot(0) }),
  trunkWalk: css.keyframes({ "0%": rot(-4), "50%": rot(9), "100%": rot(-4) }),
  trumpet: css.keyframes({ "0%": rot(0), "50%": rot(-55), "100%": rot(0) }),
  flap: css.keyframes({ "0%": rot(0), "50%": rot(-22), "100%": rot(0) }),
  blink: css.keyframes({
    "0%": { transform: [{ scaleY: 1 }] }, "94%": { transform: [{ scaleY: 1 }] },
    "96%": { transform: [{ scaleY: 0.1 }] }, "100%": { transform: [{ scaleY: 1 }] },
  }),
  zz: css.keyframes({
    "0%": { opacity: 0, transform: [{ translateX: 0 }, { translateY: 0 }, { rotate: "-8deg" }] },
    "30%": { opacity: 1 },
    "100%": { opacity: 0, transform: [{ translateX: 26 }, { translateY: -46 }, { rotate: "8deg" }] },
  }),
};

const loop = (name: unknown, seconds: number, extra: object = {}): ViewStyle =>
  ({ animationName: name, animationDuration: `${seconds}s`, animationIterationCount: "infinite", animationTimingFunction: "ease-in-out", ...extra }) as ViewStyle;
const once = (name: unknown, seconds: number, count = 1): ViewStyle =>
  ({ animationName: name, animationDuration: `${seconds}s`, animationIterationCount: count, animationTimingFunction: "ease-out" }) as ViewStyle;

// ---------- Drops for the break-time splash ----------
interface Drop { x: number; y: number; vx: number; vy: number; r: number }
function useSplash(trigger: number) {
  const [frame, setFrame] = useState<{ drops: Drop[]; t: number } | null>(null);
  useEffect(() => {
    if (!trigger) return;
    let drops: Drop[] = Array.from({ length: 18 }, () => ({ x: 222, y: 92, vx: 1 + Math.random() * 3.5, vy: -5 - Math.random() * 4, r: 2 + Math.random() * 3 }));
    let t = 0, raf = 0;
    const step = () => {
      t++;
      drops = drops.map((d) => ({ ...d, vy: d.vy + 0.35, x: d.x + d.vx, y: d.y + d.vy + 0.35 }));
      setFrame({ drops, t });
      if (t < 55) raf = requestAnimationFrame(step);
      else setFrame(null);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [trigger]);
  return frame;
}

interface Props {
  width: number;
  pose: CalfPose;
  /** Increment to play the happy poke (ear flap + trunk toot). */
  poke: number;
  /** Increment to play the celebration hop. */
  hop: number;
  /** Increment to splash water. */
  splash: number;
}

function CalfImpl({ width, pose, poke, hop, splash }: Props) {
  const s = width / VB_W;
  const height = VB_H * s;
  const at = (x: number, y: number) => ({ transformOrigin: [x * s, y * s, 0] }) as ViewStyle;
  const sleeping = pose === "sleeping";
  const walking = pose === "walking";
  const drops = useSplash(splash);

  // One-shot reactions end after their animation so idle loops resume.
  // A reaction plays while its counter is ahead of the last one that finished.
  const [finished, setFinished] = useState({ poke, hop });
  const reaction: "none" | "poke" | "hop" = hop > finished.hop ? "hop" : poke > finished.poke ? "poke" : "none";
  useEffect(() => {
    if (reaction === "none") return;
    const id = setTimeout(() => setFinished({ poke, hop }), reaction === "hop" ? 1600 : 1000);
    return () => clearTimeout(id);
  }, [reaction, poke, hop]);

  const layer = (style: ViewStyle | ViewStyle[], children: ReactElement, key?: string) => (
    <Animated.View key={key} pointerEvents="none" style={[StyleSheet.absoluteFill, style as ViewStyle]}>
      <Svg width={width} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>{children}</Svg>
    </Animated.View>
  );

  // Legs: swing while walking, fold flat while sleeping.
  const leg = (x: number, y: number, w: number, h: number, color: string, swing: "A" | "B", key: string) =>
    layer(
      sleeping
        ? [at(x + w / 2, y + h), { transform: [{ scaleY: 0.42 }] }]
        : [at(x + w / 2, y + h * 0.08), walking ? loop(swing === "A" ? K.stepA : K.stepB, 0.9) : {}],
      <Cut>{(p) => (
        <G>
          <Rect x={x} y={y} width={w} height={h} rx={9} fill={p(color)} />
          <Ellipse cx={x + w / 2} cy={y + h - 2} rx={8} ry={2.4} fill={p(C.paper)} />
        </G>
      )}</Cut>,
      key,
    );

  const dropY = sleeping ? { transform: [{ translateY: 28 * s }] } : {};

  const earAnim = reaction === "poke" ? once(K.flap, 0.25, 4) : sleeping ? loop(K.earIdle, 7) : walking ? loop(K.earWalk, 0.9) : loop(K.earIdle, 4);
  const trunkAnim =
    reaction === "hop" ? once(K.trumpet, 0.5, 3)
      : reaction === "poke" ? once(K.trumpet, 0.6)
        : sleeping ? { transform: [{ rotate: "-18deg" }] }
          : walking ? loop(K.trunkWalk, 0.9) : loop(K.trunkIdle, 3.2);

  const bodyMotion: ViewStyle =
    reaction === "hop"
      ? once(css.keyframes({ "0%": { transform: [{ translateY: 0 }] }, "40%": { transform: [{ translateY: -22 * s }] }, "100%": { transform: [{ translateY: 0 }] } }), 0.5, 3)
      : walking
        ? loop(css.keyframes({ "0%": { transform: [{ translateY: 0 }] }, "50%": { transform: [{ translateY: -3 * s }] }, "100%": { transform: [{ translateY: 0 }] } }), 0.45)
        : {};

  return (
    <View style={{ width, height }}>
      {/* ground shadow stays put */}
      {layer({}, <Ellipse cx={108} cy={166} rx={78} ry={8} fill="rgba(90,59,28,0.18)" />)}

      <Animated.View key={`body-${reaction}-${pose}`} pointerEvents="none" style={[StyleSheet.absoluteFill, bodyMotion]}>
        {layer([at(46, 92), sleeping ? dropY : loop(K.tail, 1.6)], (
          <Cut>{(p) => (
            <G>
              <Path d="M46 92 Q30 100 32 118" fill="none" stroke={p(BLUE_DARK)} strokeWidth={5} strokeLinecap="round" />
              <Circle cx={32} cy={122} r={5} fill={p(BLUE_DARK)} />
            </G>
          )}</Cut>
        ), `tail-${pose}`)}

        {leg(58, 108, 20, 54, BLUE_DARK, "A", `bl-${pose}`)}
        {leg(128, 108, 20, 54, BLUE_DARK, "B", `fl-${pose}`)}

        {layer(dropY, (
          <G>
            <Cut>{(p) => <Ellipse cx={100} cy={98} rx={60} ry={44} fill={p(BLUE)} />}</Cut>
            <Cut>{(p) => <Ellipse cx={104} cy={120} rx={42} ry={15} fill={p(BELLY)} />}</Cut>
          </G>
        ))}

        {leg(74, 112, 21, 52, BLUE, "B", `br-${pose}`)}
        {leg(142, 112, 21, 52, BLUE, "A", `fr-${pose}`)}

        {/* Head: everything inside moves with it when the calf lies down */}
        <Animated.View pointerEvents="none" style={[StyleSheet.absoluteFill, at(143, 115), sleeping ? { transform: [{ translateY: 32 * s }, { rotate: "6deg" }] } : {}]}>
          {layer({}, (
            <G>
              <Path d="M150 42 q3 -9 7 0 q3 -10 7 0 q3 -8 6 1" fill="none" stroke={BLUE_DARK} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" />
              <Cut>{(p) => <Circle cx={160} cy={76} r={36} fill={p(BLUE)} />}</Cut>
            </G>
          ))}
          {layer([at(177, 82), trunkAnim as ViewStyle], (
            <Cut>{(p) => <Path d="M178 78 Q212 96 208 126 Q207 135 214 135 Q221 135 221 142 Q220 150 210 149 Q194 148 195 130 Q197 108 172 98" fill={p(BLUE)} />}</Cut>
          ), `trunk-${pose}-${reaction}`)}
          {layer([at(152, 72), earAnim], (
            <G>
              <Cut>{(p) => <Path d="M146 54 C112 46 106 104 136 110 C150 112 156 94 152 76 Z" fill={p(BLUE)} />}</Cut>
              <Cut>{(p) => <Path d="M144 62 C120 58 118 98 138 102 C147 103 150 90 147 78 Z" fill={p(EAR_IN)} />}</Cut>
              <Path d="M141 67 C124 65 123 94 138 97 C144 98 146 89 144 80" fill="none" stroke={C.paper} strokeWidth={1.8} strokeDasharray="5 4" strokeLinecap="round" />
            </G>
          ), `ear-${pose}-${reaction}`)}
          {sleeping
            ? layer({}, <Path d="M170 69 Q176 74 182 69" fill="none" stroke={EYE} strokeWidth={3} strokeLinecap="round" />)
            : layer([at(176, 68), loop(K.blink, 5, { animationTimingFunction: "linear" })], (
              <G>
                <Ellipse cx={176} cy={68} rx={5.2} ry={6.4} fill={EYE} />
                <Circle cx={178} cy={65.5} r={1.8} fill="#fff" />
              </G>
            ), "eye")}
          {layer({}, (
            <G>
              <Cut>{(p) => <Ellipse cx={178} cy={86} rx={7} ry={4.5} fill={p(CHEEK)} />}</Cut>
              {!sleeping && <Cut>{(p) => <Path d="M180 99 Q186 103 192 98" fill="none" stroke={p(C.paper)} strokeWidth={3.6} strokeLinecap="round" />}</Cut>}
            </G>
          ))}
        </Animated.View>

        {drops && layer({}, (
          <G opacity={Math.max(0, 1 - drops.t / 55)}>
            {drops.drops.map((d, i) => <Circle key={i} cx={d.x} cy={d.y} r={d.r} fill={C.water} stroke={C.paper} strokeWidth={1} />)}
          </G>
        ))}
      </Animated.View>
    </View>
  );
}

export const Calf = memo(CalfImpl);

/** Floating "z z Z" while the calf naps. */
export function Zzz({ size = 1 }: { size?: number }) {
  return (
    <View pointerEvents="none" style={{ width: 60, height: 60 }}>
      {[0, 0.8, 1.6].map((delay, i) => (
        <Animated.Text
          key={i}
          style={[
            { position: "absolute", left: 0, top: 30, color: C.paper, fontSize: [16, 20, 26][i] * size, fontFamily: "Sniglet_800ExtraBold", textShadow: "0px 2px 3px rgba(90,59,28,0.45)" } as object,
            loop(K.zz, 2.4, { animationDelay: `${delay}s`, animationTimingFunction: "linear" }),
            { opacity: 0 },
          ]}
        >
          {i === 2 ? "Z" : "z"}
        </Animated.Text>
      ))}
    </View>
  );
}
