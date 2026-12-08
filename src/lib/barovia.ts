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

export type CampaignPhaseId =
  | "daylight"
  | "dusk"
  | "merge"
  | "midnight";

export interface CampaignPhaseMeta {
  id: CampaignPhaseId;
  label: string;
  shortLabel: string;
  description: string;
  refractionOpacity: number;
  glazeOpacity: number;
  accentText: string;
}

export const CAMPAIGN_PHASES: CampaignPhaseMeta[] = [
  {
    id: "daylight",
    label: "Daylight & Arrival",
    shortLabel: "Daylight",
    description: "Pale sunlit limestone with faint clerestory refraction.",
    refractionOpacity: 0.22,
    glazeOpacity: 0.18,
    accentText: "text-[#8F5312]",
  },
  {
    id: "dusk",
    label: "Dusk & Gathering Mists",
    shortLabel: "Dusk",
    description: "Lengthening twilight shafts as silver Mists rise across Barovia.",
    refractionOpacity: 0.48,
    glazeOpacity: 0.42,
    accentText: "text-[#214F7A]",
  },
  {
    id: "merge",
    label: "Demiplane Merge",
    shortLabel: "Merge",
    description: "Heightened prismatic refraction from Gryphon Hill's Contraption.",
    refractionOpacity: 0.74,
    glazeOpacity: 0.68,
    accentText: "text-[#5D306B]",
  },
  {
    id: "midnight",
    label: "Midnight & Strahd's Curse",
    shortLabel: "Midnight",
    description: "Full cathedral stained-glass intensity under Strahd's curse.",
    refractionOpacity: 0.96,
    glazeOpacity: 0.92,
    accentText: "text-[#8C1D2F]",
  },
];

export interface CampaignScenario {
  id: string;
  label: string;
  recommendedPreset: PresetId;
  recommendedPhase: CampaignPhaseId;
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
      "Prioritizes faction standing, hard bargains, oaths, and ethical trade-offs across Barovia and neighboring realms.",
    bestWhen:
      "Reputation, alliances, or ethical lines are the real currency in Vallaki, Krezk, Gryphon Hill, or a caravan camp.",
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
    name: "Zarovan Tarot & Mistway Drift",
    shortName: "Oracle",
    tagline:
      "Balances Zarovan Tarot leverage against Mistway drift, demiplane merges, and Manusa seer risks.",
    bestWhen:
      "Navigating Manusa time-slips, Zarovan Tarot readings, Gryphon Hill's Contraption echoes, or cross-domain Mistways.",
    weights: {
      storyLeverage: 0.4,
      safetyBonus: 0.2,
      resourceEfficiency: 0.1,
      cleanFallout: 0.3,
    },
    promptFocus:
      "Weight Zarovan/Tarokka prophecy alignment, temporal stability, Gryphon Hill merge fallout, and Mistway consequences heavily.",
  },
};

export type ZoomLevelId = "all" | "barovia" | "demiplanes" | "mists" | "archive";

export interface ZoomLevelMeta {
  id: Exclude<ZoomLevelId, "all">;
  step: string;
  shortLabel: string;
  scaleTag: string;
  title: string;
  summary: string;
  accentHex: string;
  accentText: string;
}

export const ZOOM_LEVELS: ZoomLevelMeta[] = [
  {
    id: "barovia",
    step: "01",
    shortLabel: "Barovia",
    scaleTag: "Zoom 1 · Primary Demiplane of Dread (AD&D Canon)",
    title: "Barovia & Strahd's Curse",
    summary:
      "Primary Ravenloft setting built on AD&D (1e/2e) canon—the 5e model serves only as a local reference map, never our canon map. Strahd von Zarovich is the central NPC; certain quotes hint he may be the land, yet it is 100% his curse.",
    accentHex: "#8F2233",
    accentText: "text-[#8C1D2F]",
  },
  {
    id: "demiplanes",
    step: "02",
    shortLabel: "Demiplanes",
    scaleTag: "Zoom 2 · External Demiplanes & AD&D Core",
    title: "Gryphon Hill, The Contraption & Neighboring Domains",
    summary:
      "External from Barovia: Gryphon Hill (site of the Contraption, the merge of two demiplanes, and the Alchemist—Strahd's light side), Mordentshire, Forlorn, Darkon, Invidia, Kartakass, and Sithicus.",
    accentHex: "#245685",
    accentText: "text-[#214F7A]",
  },
  {
    id: "mists",
    step: "03",
    shortLabel: "Mists & Tasques",
    scaleTag: "Zoom 3 · Beyond the Demiplanes (AD&D Van Richten Canon)",
    title: "Vistani Travelers, Three Tasques & Zarovan Tarot",
    summary:
      "Travelers from an unknown home or forge beyond the demiplanes. Divided into three tasques with distinct groups inside each—only one statement applies to all: the Vistani know the Mists.",
    accentHex: "#663775",
    accentText: "text-[#5D306B]",
  },
  {
    id: "archive",
    step: "04",
    shortLabel: "Table Archive",
    scaleTag: "Zoom 4 · Out-of-World Campaign Sync",
    title: "Session Ledger & Google Drive Archive",
    summary:
      "Step outside the fiction to sync snapshots, pull Dungeon Master notes from Google Docs, and import lead lists.",
    accentHex: "#236B54",
    accentText: "text-[#1E634D]",
  },
];

export interface CampaignLocation {
  id: string;
  zoomLevel: 1 | 2;
  name: string;
  region: string;
  sourceRef: string;
  spotlight?: boolean;
  keyFigures: string;
  summary: string;
  hookPrompt: string;
}

export const ADD_LOCATIONS: CampaignLocation[] = [
  // ZOOM 1: AD&D BAROVIA LOCATIONS
  {
    id: "annas-asylum",
    zoomLevel: 1,
    name: "Anna's Asylum (The Madhouse)",
    region: "Outskirts of Barovia",
    sourceRef: "AD&D 2e · Vampire of the Mists",
    spotlight: true,
    keyFigures: "Anna (Tatyana) · Jander Sunstar",
    summary:
      "The bleak Barovian asylum where Anna—an incarnation of Tatyana—was imprisoned as a patient and met Jander Sunstar. A focal point of grief, memory, and Strahd's recurring obsession.",
    hookPrompt:
      "Investigate the locked wing of Anna's Asylum where Anna (Tatyana) was imprisoned and met Jander Sunstar",
  },
  {
    id: "castle-ravenloft-i6",
    zoomLevel: 1,
    name: "Castle Ravenloft",
    region: "Pillarstone overlooking Barovia",
    sourceRef: "AD&D 1e · I6 Ravenloft",
    keyFigures: "Strahd von Zarovich · Sergei's Crypt",
    summary:
      "The original I6 spire perched above the village of Barovia—heart of Strahd von Zarovich's curse and the catacombs where 351 BC still echoes.",
    hookPrompt:
      "Scout the lower crypts and overlook of Castle Ravenloft to uncover how Strahd's curse anchors the valley",
  },
  {
    id: "village-of-barovia",
    zoomLevel: 1,
    name: "Village of Barovia & Blood on the Vine",
    region: "Eastern Barovia Valley",
    sourceRef: "AD&D 1e · I6 Ravenloft",
    keyFigures: "Burgomaster Kolyan Indirovich · Ireena",
    summary:
      "Shadowed town beneath the crag—home to the Blood on the Vine tavern, the burgomaster's manor, and the crossroads leading toward Anna's Asylum and the Old Svalich Road.",
    hookPrompt:
      "Question regulars at the Blood on the Vine tavern about former staff from Anna's Asylum and recent Mist sightings",
  },
  {
    id: "immol",
    zoomLevel: 1,
    name: "Immol",
    region: "Southern Balinok Foothills (AD&D Barovia)",
    sourceRef: "AD&D 2e · Realm of Terror",
    keyFigures: "Southern Barovian Wardens · Mountain Guides",
    summary:
      "High mountain settlement in AD&D's expanded southern Barovia near Mount Sawtooth—absent from the compressed 5e map, guarding passes toward Forlorn and southern Gundarak.",
    hookPrompt:
      "Travel south to Immol in the Balinok foothills to secure mountain guides and inspect southern Mist borders",
  },
  {
    id: "teufeldorf",
    zoomLevel: 1,
    name: "Teufeldorf",
    region: "Annexed Southern Barovia (former Gundarak)",
    sourceRef: "AD&D 2e · Grand Conjunction",
    keyFigures: "Gundarakite Rebels · Strahd's Tax Bailiffs",
    summary:
      "Grim, fog-choked trade town folded into Barovia after the Grand Conjunction—simmering with resentment against Strahd's rule and smugglers crossing toward Invidia.",
    hookPrompt:
      "Meet a Gundarakite informant in Teufeldorf tracking strange border shifts since the Gryphon Hill merge",
  },
  {
    id: "vallaki-lake-zarovich",
    zoomLevel: 1,
    name: "Vallaki & Lake Zarovich",
    region: "Central Barovia · Old Svalich Road",
    sourceRef: "AD&D 2e · 5e Map Reference Only",
    keyFigures: "Town Council · Lake Zarovich Fishermen",
    summary:
      "Walled town along the western shore of Lake Zarovich. The 5e module layout can serve as a handy local street/road map, while AD&D lore governs its history and politics.",
    hookPrompt:
      "Cross Lake Zarovich by boat from Vallaki to inspect an old watchtower predating the 5e road charts",
  },
  {
    id: "krezk-abbey",
    zoomLevel: 1,
    name: "Krezk & Abbey of St. Markovia",
    region: "Western Barovia",
    sourceRef: "AD&D 2e · 5e Map Reference Only",
    keyFigures: "Krezk Watch · St. Markovia's Legacy",
    summary:
      "Remote walled western settlement beneath the Abbey of St. Markovia—a quiet frontier refuge near the western Mist border.",
    hookPrompt:
      "Search the old records of Krezk for patients transferred between the western abbey and Anna's Asylum",
  },

  // ZOOM 2: EXTERNAL DEMIPLANES & AD&D CORE LOCATIONS
  {
    id: "gryphon-hill-i10",
    zoomLevel: 2,
    name: "Gryphon Hill (The House on Gryphon Hill)",
    region: "External from Barovia · Mordentshire",
    sourceRef: "AD&D 1e · I10 Ravenloft II",
    spotlight: true,
    keyFigures: "The Alchemist (Strahd's Light Side) · The Contraption",
    summary:
      "External from Barovia: the brooding hilltop estate housing the Contraption (the Apparatus), whose firing triggered the merge of two demiplanes and brought the party face-to-face with the Alchemist—Strahd's light side.",
    hookPrompt:
      "Return to the House on Gryphon Hill to inspect the Contraption's aftermath and parley with the Alchemist",
  },
  {
    id: "mordentshire-heather",
    zoomLevel: 2,
    name: "Mordentshire & Heather House",
    region: "Mordent (External Demiplane)",
    sourceRef: "AD&D 1e/2e · I10 & Realm of Terror",
    keyFigures: "Lord Wilfred Godefroy · Local Constabulary",
    summary:
      "Mist-shrouded coastal town below Gryphon Hill, haunted by ancestral ghosts, sea cliffs, and lingering echoes from when Mordent and Barovia collided.",
    hookPrompt:
      "Search Mordentshire's parish archives and Heather House for eyewitness accounts of the night the Contraption fired",
  },
  {
    id: "forlorn-tristenoira",
    zoomLevel: 2,
    name: "Forlorn & Castle Tristenoira",
    region: "Bordering Southern Barovia",
    sourceRef: "AD&D 2e · Castles Forlorn",
    keyFigures: "Tristen ApBlanc · Goblyn Packs",
    summary:
      "Bleak highland domain separated from Barovia by the southern Balinok peaks, where time slips inside ruined Castle Tristenoira and ancient druidic blood-feuds endure.",
    hookPrompt:
      "Cross the southern Balinok pass into Forlorn to study Castle Tristenoira's temporal echoes",
  },
  {
    id: "darkon-avernus",
    zoomLevel: 2,
    name: "Darkon & Castle Avernus",
    region: "Northern Core (External Demiplane)",
    sourceRef: "AD&D 2e · Realm of Terror",
    keyFigures: "Azalin Rex · The Kargat",
    summary:
      "Vast northern Core domain where the Shroud of Memory rewrites outsiders' pasts—ruled by Azalin Rex, Strahd's bitter rival in necromancy and planar escape.",
    hookPrompt:
      "Consult an exiled Darkonian scholar about Azalin Rex's notes on Gryphon Hill's Contraption",
  },
  {
    id: "invidia-hunadora",
    zoomLevel: 2,
    name: "Invidia & Castle Hunadora",
    region: "Southern Core (Bordering Barovia)",
    sourceRef: "AD&D 2e · Realm of Terror",
    keyFigures: "Gabrielle Aderre · Gundar River Smugglers",
    summary:
      "Fertile yet cursed southern domain across the Gundar River from Teufeldorf—marked by border intrigue and lingering tensions with individual caravan groups.",
    hookPrompt:
      "Cross the Gundar River from Teufeldorf into Invidia to trace smuggled alchemical components from Gryphon Hill",
  },
  {
    id: "kartakass-skald",
    zoomLevel: 2,
    name: "Kartakass & Skald",
    region: "Southern Forest Core",
    sourceRef: "AD&D 2e · Feast of Goblyns",
    keyFigures: "Harkon Lukas · Meistersingers",
    summary:
      "Theatrical woodland domain of rival bards, taverns, and predatory wolfweres—a crossroads for traveling performers and rumors from across the Core.",
    hookPrompt:
      "Attend a Skald tavern performance in Kartakass to gather rumors of Mistway shifts along the southern Core",
  },
  {
    id: "sithicus-nedragaard",
    zoomLevel: 2,
    name: "Sithicus & Nedragaard Keep",
    region: "Southern Core Frontier",
    sourceRef: "AD&D 2e · When Black Roses Die",
    keyFigures: "Lord Soth · Azrael Dak",
    summary:
      "Twilight domain of twisted silver forests and haunted memories anchored by Nedragaard Keep, where bitter echoes of betrayal mirror Strahd's own curse.",
    hookPrompt:
      "Follow a cold Mistway toward Sithicus to investigate whether Lord Soth's domain felt the Gryphon Hill merge",
  },
];

export interface VistaniTasqueInfo {
  id: "manusa" | "kaldresh" | "boem";
  name: string;
  roleFocus: string;
  tribes: string[];
  tarotNote: string;
  customsNote: string;
  accentText: string;
}

export const VISTANI_TASQUES: VistaniTasqueInfo[] = [
  {
    id: "manusa",
    name: "Manusa Tasque",
    roleFocus: "Seers, Mist-navigators, and time-sensitive wayfarers",
    tribes: ["Zarovan (Matriarch: Madam Eva)", "Canjar"],
    tarotNote:
      "Tarot / Tarokka is strongly rooted in the Zarovan (led by Matriarch Madam Eva) and practiced by certain other Vistani—never all.",
    customsNote:
      "Caravans differ even within the same tasque; Zarovan camps keep distinct ways from Canjar scholars.",
    accentText: "text-[#5D306B]",
  },
  {
    id: "kaldresh",
    name: "Kaldresh Tasque",
    roleFocus: "Artisans, smiths, horse-breeders, and traders",
    tribes: ["Equaar", "Kamii", "Vatraska"],
    tarotNote:
      "Some individuals consult or carry Tarot, while many focus on craft, livestock, or remedies rather than divination.",
    customsNote:
      "Camp layouts, travel pacing, and trade bargains vary group by group—never assume two camps operate identically.",
    accentText: "text-[#8F5312]",
  },
  {
    id: "boem",
    name: "Boem Tasque",
    roleFocus: "Performers, storytellers, dancers, and wanderers",
    tribes: ["Corvara", "Naiat"],
    tarotNote:
      "Select readers among Boem groups use Tarot alongside music and lore, though not every caravan keeps a reader.",
    customsNote:
      "Many perform dances and stories at night around the fire—yet whether this nightly revelry is genuine tradition or pure facade remains unknown.",
    accentText: "text-[#1E634D]",
  },
];

export const CAMPAIGN_SCENARIOS: CampaignScenario[] = [
  {
    id: "annas-asylum-jander",
    label: "Barovia · Anna's Asylum (Jander)",
    recommendedPreset: "investigation-relics",
    recommendedPhase: "dusk",
    contextNotes:
      "Zoom 1 (AD&D Barovia — Vampire of the Mists canon): Dusk gathers outside the grim Barovian asylum where Anna—an incarnation of Tatyana—was imprisoned and met Jander Sunstar. Party has moderate spells, one flask of holy water, and old patient ledgers pointing toward Castle Ravenloft and Immol.",
    entries: [
      "Enter the barred upper ward of Anna's Asylum to recover Anna's (Tatyana's) hidden sketchbook and Jander Sunstar's trail",
      "Question the asylum's former night orderly at the Blood on the Vine tavern before Strahd's spies reach him",
      "Follow a weathered journal clue south toward Immol in the Balinok foothills to find the priest who once tended Anna",
      "Confront a lone nocturnal watcher outside the asylum gates who smells of silver ash and Faerûnian elven cedar",
    ],
  },
  {
    id: "gryphon-hill-merge",
    label: "Gryphon Hill · The Merge",
    recommendedPreset: "moral-dilemmas",
    recommendedPhase: "merge",
    contextNotes:
      "Zoom 2 (AD&D I10 — External from Barovia): Standing on Gryphon Hill above Mordentshire after the Contraption fired, pulling two demiplanes into a strained merge. We have just met the Alchemist—Strahd's light side—while Strahd von Zarovich's curse pulses across the rift.",
    entries: [
      "Parley privately with the Alchemist (Strahd's light side) at Gryphon Hill to learn whether the Contraption can be reversed safely",
      "Sabotage the Contraption's conduit before the two demiplanes finish merging into a single unstable realm",
      "Ride down to Mordentshire and Heather House to gather parish witnesses and ward the coastal road against crossing echoes",
      "Steal the Alchemist's laboratory notes to test whether splitting Strahd weakened or sharpened his curse",
    ],
  },
  {
    id: "svalich-dusk",
    label: "Barovia · I6 Svalich Road",
    recommendedPreset: "survival-triage",
    recommendedPhase: "dusk",
    contextNotes:
      "Zoom 1 (AD&D Barovia — Strahd's Curse): Two hours before sundown on the Old Svalich Road (using 5e purely as a local road map, AD&D as primary canon). Party is at 60% HP with half spell slots remaining and a Zarovan Tarot reading from Madam Eva pointing toward Castle Ravenloft and Teufeldorf.",
    entries: [
      "Take shelter in the Village of Barovia at the Blood on the Vine tavern before wolves close the eastern gates",
      "Request hospitality at a Zarovan caravan near Tser Pool to clarify Madam Eva's Tarot spread without assuming their camp customs",
      "Press onward toward Anna's Asylum before moonrise to confirm whether Jander Sunstar's crypt-markers remain intact",
      "Detour through rising silver Mists to inspect an unmapped stone milepost pointing toward Forlorn",
    ],
  },
  {
    id: "manusa-timeslip",
    label: "Beyond Mists · Zarovan & Manusa",
    recommendedPreset: "temporal-oracle",
    recommendedPhase: "midnight",
    contextNotes:
      "Zoom 3 (AD&D Beyond the Demiplanes — Vistani Tasques & Tarot): Midnight at Tser Pool. Madam Eva, Matriarch of the Zarovan (Manusa tasque), laid down The Mists, The Seer, and The Ghost. Nearby performers dance and tell stories by firelight—possibly pure facade—while a Mistway opens toward 351 BC.",
    entries: [
      "Ask Madam Eva, Matriarch of the Zarovan, to anchor the party's memories before crossing a Manusa Mistway into 351 BC",
      "Observe the nocturnal camp dances and stories closely to test whether the revelry is earnest hospitality or deliberate facade",
      "Hire a Kaldresh Equaar guide—knowing the Vistani know the Mists—to escort the party past Teufeldorf toward Invidia",
      "Accept a whispered Dark Powers bargain offering a clean timeline reset at the cost of a party member's memories",
    ],
  },
  {
    id: "core-crossroads",
    label: "AD&D Core · Southern Passes",
    recommendedPreset: "investigation-relics",
    recommendedPhase: "daylight",
    contextNotes:
      "Zoom 2 (AD&D Core Borders): Mid-morning above Immol and Teufeldorf with full spells and cold-weather gear. Border fog between Barovia, Forlorn, and Invidia has thinned since the Gryphon Hill merge.",
    entries: [
      "Cross the southern Balinok pass into Forlorn to study Castle Tristenoira's time-slip ruins",
      "Slip across the Gundar River from Teufeldorf into Invidia to intercept smuggled Contraption coils",
      "Send word to a Darkonian contact about Azalin Rex's interest in the Alchemist of Gryphon Hill",
      "Follow a northern caravan track toward Kartakass to compare rumors of shifting Mist borders",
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
        text: "text-[#1E634D]",
        bar: "bg-[#236B54]",
        symbol: "Go",
      };
    case "Prep First":
      return {
        text: "text-[#8F5312]",
        bar: "bg-[#B8741E]",
        symbol: "Prep",
      };
    case "Hold / Risky":
      return {
        text: "text-[#214F7A]",
        bar: "bg-[#245685]",
        symbol: "Hold",
      };
    case "Avoid":
      return {
        text: "text-[#8C1D2F]",
        bar: "bg-[#962235]",
        symbol: "Stop",
      };
  }
}

export function bucketGlassTone(bucket: BucketName): {
  text: string;
  bar: string;
  hex: string;
} {
  switch (bucket) {
    case "Immediate Threat":
      return { text: "text-[#8C1D2F]", bar: "bg-[#8F2233]", hex: "#8F2233" };
    case "Prophecy & Relic":
      return { text: "text-[#8F5312]", bar: "bg-[#C27D21]", hex: "#C27D21" };
    case "Safe Haven & Ally":
      return { text: "text-[#1E634D]", bar: "bg-[#236B54]", hex: "#236B54" };
    case "Mist & Travel":
      return { text: "text-[#214F7A]", bar: "bg-[#245685]", hex: "#245685" };
    case "Dark Bargain":
      return { text: "text-[#5D306B]", bar: "bg-[#663775]", hex: "#663775" };
  }
}

export function formatPct(prob: number): string {
  return `${Math.round(Math.max(0, Math.min(1, prob)) * 100)}%`;
}

export interface SessionSnapshot {
  version: 2;
  exportedAt: string;
  presetId: PresetId;
  campaignPhase?: CampaignPhaseId;
  weights: ScoringWeights;
  contextNotes: string;
  rawEntriesText: string;
  drafts: EvaluatedLeadDraft[];
  chosenIds: string[];
  quickChecks: QuickCheckResult[];
}
