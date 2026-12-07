export type PresetId =
  | "survival-triage"
  | "investigation-relics"
  | "moral-dilemmas"
  | "temporal-oracle";

export type BucketId =
  | "immediate_threat"
  | "prophecy_relic"
  | "safe_haven_ally"
  | "mist_travel"
  | "dark_bargain";

export type BucketName =
  | "Immediate Threat"
  | "Prophecy & Relic"
  | "Safe Haven & Ally"
  | "Mist & Travel"
  | "Dark Bargain";

export type VerdictName =
  | "Pursue Now"
  | "Prep First"
  | "Hold / Risky"
  | "Avoid";

export interface AxisScores {
  perilRisk: number; // 1.0 - 10.0 (10 = extreme danger / Mists / dusk)
  storyLeverage: number; // 1.0 - 10.0 (10 = major relic / Tarokka / key truth)
  resourceCost: number; // 1.0 - 10.0 (10 = heavy HP/slots/time/gear drain)
  moralFallout: number; // 1.0 - 10.0 (10 = severe faction / ethical blowback)
}

export interface AxisConfidences {
  perilRisk: number;
  storyLeverage: number;
  resourceCost: number;
  moralFallout: number;
}

export interface GateReading {
  probability: number; // P(yes) in [0.01, 0.99]
  confidence: number;
}

export interface RiskGates {
  duskMistTrap: GateReading;
  needsPrep: GateReading;
  factionBlowback: GateReading;
  tarokkaAligned: GateReading;
  temporalParadox?: GateReading;
}

export interface ScoringWeights {
  storyLeverage: number;
  safetyBonus: number; // applied to (11 - perilRisk)
  resourceEfficiency: number; // applied to (11 - resourceCost)
  cleanFallout: number; // applied to (11 - moralFallout)
}

export interface BaroviaPreset {
  id: PresetId;
  name: string;
  shortName: string;
  tagline: string;
  bestWhen: string;
  weights: ScoringWeights;
  promptFocus: string;
}

export interface EvaluatedLeadDraft {
  id: string;
  rawText: string;
  title: string;
  bucket: BucketName;
  bucketId: BucketId;
  bucketConfidence: number;
  bucketProbabilities: Record<BucketName, number>;
  scores: AxisScores;
  scoreConfidences: AxisConfidences;
  gates: RiskGates;
  rationale: string;
  watchout: string;
}

export interface RankedBaroviaOption extends EvaluatedLeadDraft {
  weightedScore: number;
  verdict: VerdictName;
}

export interface QuickCheckResult {
  id: string;
  question: string;
  probability: number;
  confidence: number;
  verdict: "Yes" | "No";
  checkedAt: string;
}

export interface CampaignScenario {
  id: string;
  label: string;
  recommendedPreset: PresetId;
  contextNotes: string;
  entries: string[];
}

export const ALL_BUCKETS: BucketName[] = [
  "Immediate Threat",
  "Prophecy & Relic",
  "Safe Haven & Ally",
  "Mist & Travel",
  "Dark Bargain",
];

export const BUCKET_ID_TO_NAME: Record<BucketId, BucketName> = {
  immediate_threat: "Immediate Threat",
  prophecy_relic: "Prophecy & Relic",
  safe_haven_ally: "Safe Haven & Ally",
  mist_travel: "Mist & Travel",
  dark_bargain: "Dark Bargain",
};

export const BAROVIA_PRESETS: Record<PresetId, BaroviaPreset> = {
  "survival-triage": {
    id: "survival-triage",
    name: "Survival Triage",
    shortName: "Survival",
    tagline:
      "Prioritizes staying alive, conserving spell slots and HP, and beating dusk or the Mists.",
    bestWhen:
      "Party is low on healing, sundown is near, or Mist exposure threatens attrition.",
    weights: {
      storyLeverage: 0.15,
      safetyBonus: 0.4,
      resourceEfficiency: 0.35,
      cleanFallout: 0.1,
    },
    promptFocus:
      "Weight immediate survivability, sundown/Mist exposure, and spell/HP/supply conservation above long-term plot gains.",
  },
  "investigation-relics": {
    id: "investigation-relics",
    name: "Investigation & Relics",
    shortName: "Relics",
    tagline:
      "Prioritizes Tarokka leads, holy artifacts, and decisive mysteries over routine travel caution.",
    bestWhen:
      "Party has enough buffer to pursue high-value clues, allies, or Tarokka prophecies.",
    weights: {
      storyLeverage: 0.5,
      safetyBonus: 0.15,
      resourceEfficiency: 0.2,
      cleanFallout: 0.15,
    },
    promptFocus:
      "Weight prophecy threads, relics, NPC secrets, and progression leads heavily; tolerate moderate risk if clue payoff is high.",
  },
  "moral-dilemmas": {
    id: "moral-dilemmas",
    name: "Moral & Faction Dilemmas",
    shortName: "Moral",
    tagline:
      "Prioritizes faction standing, hard bargains, oaths, and ethical trade-offs across Ravenloft.",
    bestWhen:
      "Reputation, alliances, or ethical lines are the real currency in Vallaki, Krezk, or Vistani camps.",
    weights: {
      storyLeverage: 0.25,
      safetyBonus: 0.15,
      resourceEfficiency: 0.15,
      cleanFallout: 0.45,
    },
    promptFocus:
      "Weight faction loyalty, collateral harm, oaths, and long-term ethical consequences as the primary decision driver.",
  },
  "temporal-oracle": {
    id: "temporal-oracle",
    name: "Oracle & Manusa Time-Slip",
    shortName: "Oracle",
    tagline:
      "Balances Tarokka prophecy leverage against Mistway drift, paradox fallout, and Manusa seer risks.",
    bestWhen:
      "Navigating Vistani Manusa time-travel rifts, High Deck tarot readings, or cross-domain Ravenloft Mistways.",
    weights: {
      storyLeverage: 0.4,
      safetyBonus: 0.2,
      resourceEfficiency: 0.1,
      cleanFallout: 0.3,
    },
    promptFocus:
      "Weight Tarokka prophecy alignment, Manusa temporal stability, and paradox/Mistway consequences heavily.",
  },
};

export const CAMPAIGN_SCENARIOS: CampaignScenario[] = [
  {
    id: "svalich-dusk",
    label: "Svalich Road at Dusk",
    recommendedPreset: "survival-triage",
    contextNotes:
      "Two hours before sundown on the Old Svalich Road. Party is at 60% HP with half spell slots remaining, two healing potions, no silvered weapons yet, and a Tarokka reading pointing toward Vallaki and the Wizards of Wines.",
    entries: [
      "Push through the Svalich Woods toward Old Bonegrinder to investigate missing children before nightfall",
      "Take shelter at the Vistani camp by Tser Pool and barter supplies for insight on Madam Eva's card reading",
      "Detour through rising silver Mists to retrieve a glinting locket spotted off the muddy wagon trail",
      "Accept Baron Vargas's emissary offer in Vallaki to attend the Festival of the Blazing Sun in exchange for public loyalty",
    ],
  },
  {
    id: "manusa-timeslip",
    label: "Manusa Time-Slip & Oracle",
    recommendedPreset: "temporal-oracle",
    contextNotes:
      "Midnight at Tser Pool. A Manusa tasque raunie drew The Mists, The Seer, and The Ghost from the High Deck. A temporal Mistway has opened back toward 351 BC Castle Ravenloft on Tatyana's wedding eve, while Darkon's borders shudder in the fog.",
    entries: [
      "Step through the Manusa temporal Mistway into 351 BC Barovia to witness the wedding night before the curse fell",
      "Ask Madam Eva to bind the party's memories to a silver Tarokka focus before attempting any time jump",
      "Follow a Vistani caravan guide along an uncharted Mistway into Darkon to consult Kargatane chronomancy archives",
      "Accept a whispered Dark Powers bargain offering a clean timeline reset at the cost of a party member's memories",
    ],
  },
  {
    id: "vallaki-crisis",
    label: "Vallaki Festival Crisis",
    recommendedPreset: "moral-dilemmas",
    contextNotes:
      "Late afternoon inside Vallaki walls. St. Andral's bones are missing, Lady Wachter invited the party to dinner tonight, Izek is hunting Ireena, and the Martikovs at the Blue Water Inn quietly hinted at trouble at the vineyard.",
    entries: [
      "Confront Henrik van der Voort at the coffin maker's shop before dusk to recover St. Andral's stolen bones",
      "Attend Fiona Wachter's private dinner and hear her proposal to depose Baron Vallakovich",
      "Escort Ireena out of Vallaki under cover of rain toward the abbey walls of Krezk",
      "Intercept Urwin Martikov's raven message and ride immediately for the Wizards of Wines winery",
    ],
  },
  {
    id: "amber-relics",
    label: "Tarokka Relic Crossroads",
    recommendedPreset: "investigation-relics",
    contextNotes:
      "Mid-morning after a long rest with full spells and cold-weather gear. The Sunsword was foretold near Argynvostholt, an ally waits in the mountains, and Strahd's black carriage was seen idling at the crossroads.",
    entries: [
      "Infiltrate the ruined hall of Argynvostholt to locate the dragon skull clue and Sunsword chamber",
      "Ascend Tsolenka Pass toward the Amber Temple knowing dark vestiges bargain in blood and corruption",
      "Accept Strahd's wax-sealed dinner invitation to Castle Ravenloft to scout the crypts from within",
      "Follow a lone Keepers of the Feather wereraven north to a hidden supply cache and lore journal",
    ],
  },
];

export function clampScore(value: number): number {
  if (!Number.isFinite(value)) return 5;
  return Math.max(1, Math.min(10, Number(value.toFixed(1))));
}

export function normalizeWeights(raw: ScoringWeights): ScoringWeights {
  const s = Math.max(0, raw.storyLeverage);
  const p = Math.max(0, raw.safetyBonus);
  const r = Math.max(0, raw.resourceEfficiency);
  const m = Math.max(0, raw.cleanFallout);
  const sum = s + p + r + m;

  if (sum <= 0) {
    return {
      storyLeverage: 0.25,
      safetyBonus: 0.25,
      resourceEfficiency: 0.25,
      cleanFallout: 0.25,
    };
  }

  return {
    storyLeverage: s / sum,
    safetyBonus: p / sum,
    resourceEfficiency: r / sum,
    cleanFallout: m / sum,
  };
}

export function computeWeightedScore(
  scores: AxisScores,
  rawWeights: ScoringWeights
): number {
  const w = normalizeWeights(rawWeights);
  const p = clampScore(scores.perilRisk);
  const l = clampScore(scores.storyLeverage);
  const r = clampScore(scores.resourceCost);
  const m = clampScore(scores.moralFallout);

  const total =
    w.storyLeverage * l +
    w.safetyBonus * (11 - p) +
    w.resourceEfficiency * (11 - r) +
    w.cleanFallout * (11 - m);

  return Number(total.toFixed(2));
}

export function deriveVerdict(
  presetId: PresetId,
  scores: AxisScores,
  weightedScore: number
): VerdictName {
  const p = clampScore(scores.perilRisk);
  const l = clampScore(scores.storyLeverage);
  const r = clampScore(scores.resourceCost);
  const m = clampScore(scores.moralFallout);

  if (presetId === "survival-triage") {
    if (weightedScore < 4.2 || p >= 9) return "Avoid";
    if (weightedScore >= 7.2 && p <= 6 && r <= 6) return "Pursue Now";
    if (weightedScore >= 5.5 && r >= 7) return "Prep First";
    return "Hold / Risky";
  }

  if (presetId === "investigation-relics") {
    if (weightedScore < 4.5 || (l <= 3 && p >= 7)) return "Avoid";
    if (weightedScore >= 6.6 && l >= 7) return "Pursue Now";
    if (l >= 7 && r >= 7) return "Prep First";
    return "Hold / Risky";
  }

  if (presetId === "temporal-oracle") {
    if (weightedScore < 4.4 || (p >= 9 && m >= 8)) return "Avoid";
    if (weightedScore >= 6.7 && l >= 7 && m <= 6) return "Pursue Now";
    if (l >= 7 && (p >= 7 || m >= 7)) return "Prep First";
    return "Hold / Risky";
  }

  // moral-dilemmas
  if (weightedScore < 4.5 || m >= 9) return "Avoid";
  if (weightedScore >= 6.8 && m <= 5) return "Pursue Now";
  if (m >= 7 && l >= 6) return "Prep First";
  return "Hold / Risky";
}

export function weightsDifferFromPreset(
  weights: ScoringWeights,
  presetId: PresetId
): boolean {
  const preset = BAROVIA_PRESETS[presetId].weights;
  return (
    Math.abs(weights.storyLeverage - preset.storyLeverage) > 0.001 ||
    Math.abs(weights.safetyBonus - preset.safetyBonus) > 0.001 ||
    Math.abs(weights.resourceEfficiency - preset.resourceEfficiency) > 0.001 ||
    Math.abs(weights.cleanFallout - preset.cleanFallout) > 0.001
  );
}

export function verdictTone(verdict: VerdictName): {
  text: string;
  bar: string;
  symbol: string;
} {
  switch (verdict) {
    case "Pursue Now":
      return {
        text: "text-emerald-700",
        bar: "bg-emerald-600",
        symbol: "Go",
      };
    case "Prep First":
      return {
        text: "text-[#9A5B13]",
        bar: "bg-[#B46B18]",
        symbol: "Prep",
      };
    case "Hold / Risky":
      return {
        text: "text-sky-700",
        bar: "bg-sky-600",
        symbol: "Hold",
      };
    case "Avoid":
      return {
        text: "text-rose-700",
        bar: "bg-rose-600",
        symbol: "Stop",
      };
  }
}

export function formatPct(prob: number): string {
  return `${Math.round(Math.max(0, Math.min(1, prob)) * 100)}%`;
}

export interface SessionSnapshot {
  version: 2;
  exportedAt: string;
  presetId: PresetId;
  weights: ScoringWeights;
  contextNotes: string;
  rawEntriesText: string;
  drafts: EvaluatedLeadDraft[];
  chosenIds: string[];
  quickChecks: QuickCheckResult[];
}
