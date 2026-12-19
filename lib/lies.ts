// Quick-reference guide for common lies. Written for right-handed golfers (left-handers swap left/right).
import { S, type Source } from "./sources";

export type Lie = {
  id: string;
  name: string;
  /** Short tab label that fits five across on a phone. */
  short: string;
  summary: string;
  setup: string[];
  swing: string[];
  expect: string;
  sources: Source[];
};

export const LIES: Lie[] = [
  {
    id: "fairway",
    short: "Fairway",
    name: "Fairway",
    summary: "A clean lie. Use your normal setup and focus on hitting the ball first, then the turf.",
    setup: [
      "Mid-iron: feet about shoulder width, ball just forward of centre.",
      "Longer clubs a little wider and further forward; wedges narrower and more central.",
      "Start with your weight even between your feet.",
    ],
    swing: [
      "Shift onto your lead side as you start down, to around 60% on the lead foot.",
      "Aim to brush the turf just in front of the ball: ball first, then ground.",
    ],
    expect: "Your normal distance and flight. This is the baseline for every other lie.",
    sources: [S.gmStance, S.mgsPressure, S.golftecSway],
  },
  {
    id: "rough",
    short: "Rough",
    name: "Rough",
    summary: "Read the lie first. The less of the ball you can see, the more conservative you should be.",
    setup: [
      "Look behind the ball: can the clubface reach it without catching a clump of grass?",
      "Ball sitting up: a short iron is fine. Grass around it: take more loft, ball back, firmer grip. Buried: take a wedge and just get out.",
      "Ball central or slightly back, lean toward the target with your weight forward, so you come in steeper.",
    ],
    swing: [
      "Pick your exit before your target: the cleanest way back to short grass, even sideways.",
      "Swing down through the ball with committed speed. A shorter follow-through is normal.",
    ],
    expect: "Grass can twist the face or slow the club, so aim for a bigger safe area and aim to limit the damage.",
    sources: [S.pgaRough2026, S.golfRough],
  },
  {
    id: "bunker",
    short: "Bunker",
    name: "Bunker (greenside)",
    summary: "Hit the sand, not the ball. The sand throws the ball out.",
    setup: [
      "Use a sand wedge. Its rounded sole (bounce) glides through sand instead of digging.",
      "Ball just forward of centre, feet aimed slightly left of target, clubface a little open.",
      "Build a stable base with your weight favouring your lead side.",
    ],
    swing: [
      "Enter the sand about 5–8 cm (2–3 in) behind the ball as a starting point.",
      "Make a full, committed swing and splash out a long, shallow divot of sand. Don't slow down.",
      "Practise by drawing a line in a practice bunker and checking where you enter.",
    ],
    expect: "A higher, softer shot. Firm or wet sand needs less sand taken; adjust from there.",
    sources: [S.finchBunker, S.mamgBunker2026, S.stenzelBunker],
  },
  {
    id: "uphill",
    short: "Uphill",
    name: "Uphill slope",
    summary: "Your lead foot is higher than your trail foot. The slope acts like a launch pad.",
    setup: [
      "Tilt your shoulders to match the slope (trail shoulder lower) and keep that tilt from start to finish.",
      "Let more of your weight sit on your lower (trail) foot.",
      "Play the ball a bit forward in your stance.",
      "Take more club: the slope adds loft.",
    ],
    swing: [
      "Make a smooth, balanced swing up the slope. Don't fight it by leaning into the hill.",
    ],
    expect: "Higher and shorter than normal, and it tends to go left.",
    sources: [S.anyLie, S.unevenGuide, S.spradley],
  },
  {
    id: "downhill",
    short: "Downhill",
    name: "Downhill slope",
    summary: "Your lead foot is lower than your trail foot. The trickiest of the slopes.",
    setup: [
      "Set your shoulders parallel to the slope. Don't try to stand straight against it.",
      "Keep your weight forward, with more pressure on your lower (lead) foot. Don't hang back.",
      "Play the ball further back than normal and grip down about 2–3 cm (1 in).",
      "Take more loft: the slope takes loft off the club.",
    ],
    swing: [
      "Use a shorter backswing for control.",
      "Swing down the slope and feel like you're trapping the ball. You can let your trail foot step through after impact.",
      "Aim a little left, as the ball tends to go right.",
    ],
    expect: "Lower and further than normal, often with a fade. The common misses are fat and thin.",
    sources: [S.gdDownhill, S.callahanDownhill, S.unevenGuide, S.spradley],
  },
];
