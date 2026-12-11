import React, { useRef } from "react";
import { View } from "react-native";
import Svg, { Circle, ClipPath, Defs, Ellipse, G, Path, Rect } from "react-native-svg";
import { createRng } from "../../game/rng";

/**
 * A suspect portrait drawn from layers (face, hair, clothes, accessories). The
 * layers are picked by a seed (the suspect's name), so the same person always
 * looks the same — no image assets, works offline.
 */

export type Mood = "calm" | "nervous" | "cleared";

const SKIN = ["#F2D3B6", "#E8B98F", "#D49A6A", "#B57A4F", "#8D5A3B", "#6B4229"];
const HAIR = ["#1E1A17", "#2E2119", "#4A3322", "#7A5230", "#B08850", "#8E8A84", "#5A2A1E"];
const CLOTH = ["#2B3240", "#3A2E2A", "#24342C", "#3D2B3F", "#4A4036", "#1F2A36", "#40302A"];
const ACCENT = ["#9B3434", "#2F5E8E", "#B08A3E", "#6A4A9B", "#2F7E5E", "#A35A2A"];
const SHIRT = "#E8E4DA";
const INK = "#1A1410";

type MaleHair = "short" | "part" | "slick" | "curly" | "bald";
type FemaleHair = "long" | "bob" | "bun" | "pony";
type Outfit = "suit" | "turtleneck" | "blouse" | "coat";

interface Look {
  skin: string;
  hair: string;
  cloth: string;
  accent: string;
  hairStyle: MaleHair | FemaleHair;
  outfit: Outfit;
  brow: 0 | 1 | 2; // neutral, stern, arched
  mouth: 0 | 1 | 2; // neutral, smirk, stern
  glasses: boolean;
  mustache: boolean;
  beard: boolean;
  earrings: boolean;
  hat: boolean;
  jaw: number;
}

function lookFor(seed: string, gender: "m" | "f"): Look {
  const r = createRng("portrait:" + seed);
  const male = gender === "m";
  const hairStyle = male
    ? r.pick<MaleHair>(["short", "part", "slick", "curly", "bald"])
    : r.pick<FemaleHair>(["long", "bob", "bun", "pony"]);
  const facial = male ? r.next() : 1;
  return {
    skin: r.pick(SKIN),
    hair: r.pick(HAIR),
    cloth: r.pick(CLOTH),
    accent: r.pick(ACCENT),
    hairStyle,
    outfit: male ? r.pick<Outfit>(["suit", "suit", "turtleneck", "coat"]) : r.pick<Outfit>(["blouse", "turtleneck", "coat", "suit"]),
    brow: r.int(0, 2) as 0 | 1 | 2,
    mouth: r.int(0, 2) as 0 | 1 | 2,
    glasses: r.next() < 0.3,
    mustache: facial < 0.25,
    beard: facial >= 0.25 && facial < 0.4,
    earrings: !male && r.next() < 0.55,
    hat: male && hairStyle !== "curly" && r.next() < 0.2,
    jaw: 20 + r.int(0, 2),
  };
}

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c * (1 + amount))));
  const rr = f(n >> 16);
  const gg = f((n >> 8) & 255);
  const bb = f(n & 255);
  return "#" + ((1 << 24) | (rr << 16) | (gg << 8) | bb).toString(16).slice(1);
}

let clipCounter = 0;

interface Props {
  seed: string;
  gender: "m" | "f";
  color: string;
  size?: number;
  mood?: Mood;
  /** Draw without the round frame (e.g. inside a photo). */
  square?: boolean;
}

export function Portrait({ seed, gender, color, size = 48, mood = "calm", square }: Props) {
  const clipId = useRef(`pc${++clipCounter}`).current;
  const L = lookFor(seed, gender);
  const skinDark = shade(L.skin, -0.25);
  const clothDark = shade(L.cloth, -0.35);
  const nervous = mood === "nervous";

  const backHair = () => {
    switch (L.hairStyle) {
      case "long":
        return <Path d="M30 46 C28 22 40 18 50 18 C60 18 72 22 70 46 L72 82 C62 86 38 86 28 82 Z" fill={L.hair} />;
      case "bob":
        return (
          <Path
            d="M30 46 C28 22 40 18 50 18 C60 18 72 22 70 46 L71 64 C64 67 58 66 56 63 L44 63 C42 66 36 67 29 64 Z"
            fill={L.hair}
          />
        );
      case "bun":
        return <Circle cx={50} cy={19} r={8} fill={L.hair} />;
      case "pony":
        return <Path d="M63 29 C79 33 79 57 70 72 C72 55 70 42 61 35 Z" fill={L.hair} />;
      default:
        return null;
    }
  };

  const frontHair = () => {
    if (L.hat) {
      return (
        <G fill={L.hair}>
          <Path d="M32.5 48 C32 40 33.5 35 36 33 L36 46 Z" />
          <Path d="M67.5 48 C68 40 66.5 35 64 33 L64 46 Z" />
        </G>
      );
    }
    switch (L.hairStyle) {
      case "short":
        return (
          <Path
            d="M32.5 44 C31 24 42 21 50 21 C58 21 69 24 67.5 44 C66 36 62 31 55 30 C48 29 40 31 35 36 C34 38 33 41 32.5 44 Z"
            fill={L.hair}
          />
        );
      case "part":
        return (
          <Path
            d="M32.5 45 C30 22 48 18 56 21 C64 23 70 30 67.5 45 C66 36 64 32 60 30 C54 31 44 32 38 35 C35 38 33.5 41 32.5 45 Z"
            fill={L.hair}
          />
        );
      case "slick":
        return <Path d="M33 40 C33 24 44 22 50 22 C56 22 67 24 67 40 C63 30 37 30 33 40 Z" fill={L.hair} />;
      case "curly":
        return (
          <G fill={L.hair}>
            {[
              [34.5, 38],
              [37, 31],
              [43, 26],
              [50.5, 24.5],
              [58, 26],
              [63.5, 31],
              [66, 38],
            ].map(([x, y]) => (
              <Circle key={`${x}`} cx={x} cy={y} r={5.6} />
            ))}
          </G>
        );
      case "bald":
        return (
          <G fill={L.hair}>
            <Path d="M32.5 48 C32 41 33.5 37 36 35.5 L35.5 46 Z" />
            <Path d="M67.5 48 C68 41 66.5 37 64 35.5 L64.5 46 Z" />
          </G>
        );
      case "long":
        return (
          <Path
            d="M32 46 C30 22 46 18 54 20 C64 22 70 30 68 46 C66 36 62 30 56 29 C50 33 42 36 36 38 C34 40 33 43 32 46 Z"
            fill={L.hair}
          />
        );
      case "bob":
        return (
          <Path d="M32 44 C31 22 69 22 68 44 C66 36 64 33 60 33 L40 33 C36 33 34 37 32 44 Z" fill={L.hair} />
        );
      default:
        return <Path d="M33 42 C32 24 44 21 50 21 C56 21 68 24 67 42 C62 31 38 31 33 42 Z" fill={L.hair} />;
    }
  };

  const outfit = () => {
    switch (L.outfit) {
      case "suit":
        return (
          <G>
            <Path d="M42 74 L50 92 L58 74 Z" fill={SHIRT} />
            <Path d="M48.6 76 L51.4 76 L53 88 L50 92 L47 88 Z" fill={L.accent} />
            <Path d="M42 74 L50 93 L37 80 Z" fill={clothDark} />
            <Path d="M58 74 L50 93 L63 80 Z" fill={clothDark} />
          </G>
        );
      case "turtleneck":
        return <Rect x={40.5} y={65} width={19} height={11} rx={5} fill={shade(L.cloth, 0.15)} />;
      case "blouse":
        return <Path d="M40 75 L50 85 L60 75 L56.5 73.5 L50 79.5 L43.5 73.5 Z" fill={SHIRT} />;
      case "coat":
        return (
          <G>
            <Path d="M40 73 Q50 82 60 73 L61 78 Q50 87 39 78 Z" fill={L.accent} />
            <Path d="M38 78 L46 100 L30 100 Z" fill={clothDark} />
            <Path d="M62 78 L54 100 L70 100 Z" fill={clothDark} />
          </G>
        );
    }
  };

  // Eyebrows: inner ends rise when nervous; stern brows slope down inward.
  const brows = nervous
    ? ["M40 38.5 L46.5 35.5", "M53.5 35.5 L60 38.5"]
    : L.brow === 1
      ? ["M40 37 L46.5 38.8", "M53.5 38.8 L60 37"]
      : L.brow === 2
        ? ["M40 38.5 Q43 35.5 46.5 37.5", "M53.5 37.5 Q57 35.5 60 38.5"]
        : ["M40 37.8 L46.5 37.4", "M53.5 37.4 L60 37.8"];

  const mouth =
    mood === "cleared"
      ? "M45 58.5 Q50 62.5 55 58.5"
      : nervous
        ? "M44.5 60 Q46.8 58 49 60 Q51.3 62 53.5 60 Q55 58.8 55.8 59.6"
        : L.mouth === 1
          ? "M45 59.5 Q51 61 56 57.8"
          : L.mouth === 2
            ? "M45 60.3 Q50 58.6 55 60.3"
            : "M45 59.3 Q50 60.3 55 59.3";

  const content = (
    <G>
      <Rect x={0} y={0} width={100} height={100} fill="#17171C" />
      <Circle cx={50} cy={38} r={42} fill={color} opacity={0.16} />
      {backHair()}
      <Path d="M8 100 C10 82 26 73 50 73 C74 73 90 82 92 100 Z" fill={L.cloth} />
      <Rect x={43} y={58} width={14} height={18} rx={5} fill={L.skin} />
      <Rect x={43} y={60} width={14} height={5} fill={skinDark} opacity={0.35} />
      {outfit()}
      <Ellipse cx={32.5} cy={47} rx={3.6} ry={5} fill={L.skin} />
      <Ellipse cx={67.5} cy={47} rx={3.6} ry={5} fill={L.skin} />
      <Ellipse cx={50} cy={45} rx={17.5} ry={L.jaw} fill={L.skin} />
      <Path d={`M33 45 Q34 ${45 + L.jaw * 0.8} 50 ${45 + L.jaw}`} stroke={skinDark} strokeWidth={2} opacity={0.25} fill="none" />
      {L.beard && (
        <Path d="M33 47 Q34 66 50 67 Q66 66 67 47 Q64 59 56 60.5 Q50 62.5 44 60.5 Q36 59 33 47 Z" fill={L.hair} />
      )}
      {frontHair()}
      {L.hat && (
        <G>
          <Path d="M36 30 Q36 14 50 13 Q64 14 64 30 Z" fill="#202024" />
          <Rect x={36} y={25.5} width={28} height={4} fill={L.accent} />
          <Ellipse cx={50} cy={30} rx={26} ry={4.5} fill="#2A2A30" />
        </G>
      )}
      {/* Eyes */}
      {nervous ? (
        <G>
          <Circle cx={43} cy={44.5} r={3} fill="#F5F1E8" />
          <Circle cx={57} cy={44.5} r={3} fill="#F5F1E8" />
          <Circle cx={44.2} cy={44.6} r={1.6} fill={INK} />
          <Circle cx={58.2} cy={44.6} r={1.6} fill={INK} />
        </G>
      ) : (
        <G fill={INK}>
          <Ellipse cx={43} cy={44.5} rx={1.9} ry={mood === "cleared" ? 1.3 : 1.9} />
          <Ellipse cx={57} cy={44.5} rx={1.9} ry={mood === "cleared" ? 1.3 : 1.9} />
        </G>
      )}
      <G stroke={L.hairStyle === "bald" ? skinDark : L.hair} strokeWidth={2.1} strokeLinecap="round" fill="none">
        <Path d={brows[0]} />
        <Path d={brows[1]} />
      </G>
      <Path d="M50.5 45 Q48 51 49 53.2 Q50.5 54.2 52.3 53.2" stroke={skinDark} strokeWidth={1.4} fill="none" strokeLinecap="round" />
      {L.mustache && <Path d="M43.5 56.8 Q50 52.8 56.5 56.8 Q50 55.6 43.5 56.8 Z" fill={L.hair} stroke={L.hair} strokeWidth={1.6} />}
      <Path d={mouth} stroke={shade(L.skin, -0.5)} strokeWidth={1.6} fill="none" strokeLinecap="round" />
      {L.glasses && (
        <G stroke={INK} strokeWidth={1.4} fill="#FFFFFF" fillOpacity={0.08}>
          <Circle cx={43} cy={44.5} r={4.6} />
          <Circle cx={57} cy={44.5} r={4.6} />
          <Path d="M47.6 44 Q50 42.8 52.4 44" fill="none" />
        </G>
      )}
      {L.earrings && (
        <G fill="#D4A84B">
          <Circle cx={32.5} cy={53.3} r={1.6} />
          <Circle cx={67.5} cy={53.3} r={1.6} />
        </G>
      )}
      {nervous && <Path d="M67 31 Q64.6 36 66.4 37.8 Q68.8 36.6 67 31 Z" fill="#9CC8E8" />}
    </G>
  );

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox={square ? "0 0 100 100" : "9 6 82 82"}>
        {square ? (
          content
        ) : (
          <>
            <Defs>
              <ClipPath id={clipId}>
                <Circle cx={50} cy={47} r={40} />
              </ClipPath>
            </Defs>
            <G clipPath={`url(#${clipId})`}>{content}</G>
            <Circle cx={50} cy={47} r={40} stroke={color} strokeWidth={2.6} fill="none" />
          </>
        )}
      </Svg>
    </View>
  );
}
