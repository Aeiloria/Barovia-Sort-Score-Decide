import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const IS_PRODUCTION = process.env.NODE_ENV === "production";

type BucketId =
  | "immediate_threat"
  | "prophecy_relic"
  | "safe_haven_ally"
  | "mist_travel"
  | "dark_bargain";

type BucketName =
  | "Immediate Threat"
  | "Prophecy & Relic"
  | "Safe Haven & Ally"
  | "Mist & Travel"
  | "Dark Bargain";

const BUCKET_CRITERIA: Record<BucketId, string> = {
  immediate_threat:
    "Imminent combat ambush, lethal monster encounter, active siege, or urgent life-or-death crisis.",
  prophecy_relic:
    "Tarokka card reading lead, sacred artifact (Sunsword, Holy Symbol, Tome), fated ally, or major campaign truth.",
  safe_haven_ally:
    "Shelter before dusk, trusted NPC sanctuary, rest and recovery, supply barter, or allied faction rendezvous.",
  mist_travel:
    "Wilderness detour, Svalich Road trek, encroaching silver Mists hazard, weather delay, or nightfall navigation.",
  dark_bargain:
    "Morally compromised pact, political coercion, faction oath with collateral harm, or Amber Temple temptation.",
};

const BUCKET_ID_TO_NAME: Record<BucketId, BucketName> = {
  immediate_threat: "Immediate Threat",
  prophecy_relic: "Prophecy & Relic",
  safe_haven_ally: "Safe Haven & Ally",
  mist_travel: "Mist & Travel",
  dark_bargain: "Dark Bargain",
};

// Ordered 10-level rubrics (lowest index 0 -> score 1, highest index 9 -> score 10)
const PERIL_RISK_RUBRIC = [
  "1 - Sheltered sanctuary with negligible physical danger or Mist exposure.",
  "2 - Safe local terrain in daylight with minor caution needed.",
  "3 - Routine Barovian road or settlement with mild watchfulness required.",
  "4 - Moderate uncertainty; minor hazards, spies, or uneasy locals.",
  "5 - Noticeable danger; potential skirmish, warded room, or dusk pressure.",
  "6 - Serious risk of ambush, trap, wolves, or hostile faction confrontation.",
  "7 - High peril; deadly monsters, cursed ground, or encroaching Mists.",
  "8 - Severe threat of party casualties, hags/vampire spawn, or nightfall entrapment.",
  "9 - Extreme mortal danger; overwhelming foes, lethal trap, or Strahd's direct gaze.",
  "10 - Near-certain TPK, lethal Mist consumption, or suicidal assault unprepared.",
];

const STORY_LEVERAGE_RUBRIC = [
  "1 - Irrelevant side distraction with no link to Barovia's core conflict.",
  "2 - Minor atmospheric rumor with very little actionable payoff.",
  "3 - Small local lead or modest supply gain unrelated to main threads.",
  "4 - Useful regional context or minor NPC contact.",
  "5 - Solid side quest advancing local town stability or faction insight.",
  "6 - Meaningful campaign thread connecting to major Barovian NPCs or locations.",
  "7 - High-value clue advancing a core faction arc, ally recruitment, or relic trail.",
  "8 - Major breakthrough tied directly to Madam Eva's Tarokka reading or key lore.",
  "9 - Critical turning point unlocking a fated ally, sanctuary, or artifact location.",
  "10 - Pivotal campaign centerpiece: claiming a primary relic or confronting Strahd's weakness.",
];

const RESOURCE_COST_RUBRIC = [
  "1 - Virtually free; takes minutes with no HP, spell, or supply loss.",
  "2 - Minimal effort; minor coin barter or short walk in daylight.",
  "3 - Light toll; uses brief travel time or a single utility resource.",
  "4 - Moderate effort; consumes meaningful daylight hours or minor consumables.",
  "5 - Notable drain; likely costs several spell slots, HP, or scarce rations.",
  "6 - Heavy strain; multi-hour trek or demanding encounter draining key abilities.",
  "7 - Steep attrition; consumes healing potions, high-level slots, or daylight margin.",
  "8 - Punishing toll; risks exhaustion, depleted healing, and stranding past dusk.",
  "9 - Severe depletion; requires nearly all party resources and specialized holy/silver gear.",
  "10 - Total exhaustion; drains every spell, potion, and HP reserve with no rest window.",
];

const MORAL_FALLOUT_RUBRIC = [
  "1 - Ethically clean action that strengthens goodwill and honors party oaths.",
  "2 - Benign choice with negligible social or ethical friction.",
  "3 - Minor awkwardness or petty gossip with no lasting consequence.",
  "4 - Mild tension with an NPC or faction; manageable diplomacy.",
  "5 - Real ethical trade-off or political favor that creates obligations.",
  "6 - Significant faction friction; risks angering Vallaki, Krezk, or Vistani leaders.",
  "7 - Heavy moral compromise, collateral civilian risk, or strained alliances.",
  "8 - Severe betrayal of trust, broken oath, or hostile retaliation from a faction.",
  "9 - Grave ethical corruption, innocent lives sacrificed, or permanent faction enmity.",
  "10 - Irreversible dark pact, soul corruption, or catastrophic fallout across Barovia.",
];

function getClients() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }

  // Dedicated v1beta client for Gemini Decisions API (gemini-decision-1)
  const decisionsAi = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  // Standard client for brief tactical text enrichment (title, rationale, watchout)
  const textAi = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });

  return { decisionsAi, textAi };
}

function extractApiError(err: unknown): { status: number; message: string } {
  if (err && typeof err === "object") {
    const maybeStatus = (err as { status?: number }).status;
    const maybeMessage = (err as { message?: string }).message;
    const status =
      typeof maybeStatus === "number" && maybeStatus >= 400 && maybeStatus < 600
        ? maybeStatus
        : 500;
    const message =
      typeof maybeMessage === "string" && maybeMessage.length > 0
        ? maybeMessage
        : "Gemini API request failed.";
    return { status, message };
  }
  return { status: 500, message: "Unexpected server error during evaluation." };
}

interface NarrativeDraft {
  index: number;
  title: string;
  rationale: string;
  watchout: string;
}

function extractInteractionJson(interaction: {
  output_text?: string | null;
  steps?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string }>;
  }>;
}): string {
  if (typeof interaction.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text.trim();
  }
  const steps = interaction.steps ?? [];
  for (let i = steps.length - 1; i >= 0; i--) {
    const step = steps[i];
    if (step.type === "model_output" && Array.isArray(step.content)) {
      const textBlock = step.content.find(
        (c) => c.type === "text" && typeof c.text === "string"
      );
      if (textBlock?.text) {
        return textBlock.text.trim();
      }
    }
  }
  return "";
}

const embeddingCache = new Map<string, number[]>();

function cosineSimilarity(a: number[], b: number[]): number {
  const len = Math.min(a.length, b.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom > 0 ? dot / denom : 0;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: "8mb" }));

  // Primary endpoint: Sort, Score & Risk-Gate via Gemini Decision 1 (ai.decisions.create)
  // paired with concise editorial rationale/watchout via gemini-4-hydrogen
  app.post("/api/triage", async (req, res) => {
    const clients = getClients();
    if (!clients) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.",
      });
      return;
    }

    const body = req.body as {
      contextNotes?: unknown;
      entries?: unknown;
      presetName?: unknown;
      presetFocus?: unknown;
    };

    const contextNotes =
      typeof body.contextNotes === "string" ? body.contextNotes.trim() : "";
    const rawEntries = Array.isArray(body.entries)
      ? body.entries
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter((item) => item.length > 0)
      : [];

    if (rawEntries.length === 0) {
      res.status(400).json({
        error: "Provide at least one Barovia lead, rumor, or choice to evaluate.",
      });
      return;
    }

    if (rawEntries.length > 15) {
      res.status(400).json({
        error: "Please evaluate at most 15 leads per batch.",
      });
      return;
    }

    const presetName =
      typeof body.presetName === "string" ? body.presetName : "Survival Triage";
    const presetFocus =
      typeof body.presetFocus === "string"
        ? body.presetFocus
        : "Balance survival, plot leverage, resource cost, and faction fallout.";

    const structuredPayload = {
      campaign_setting:
        "AD&D 1e/2e Ravenloft is the PRIMARY RESOURCE (5e Curse of Strahd may serve only as a local reference locations map, NOT our canon map or lore). Organized by zoom level: (1) Barovia — primary Demiplane of Dread; Strahd von Zarovich is main NPC (quotes hint he may be the land, 100% his curse); includes Castle Ravenloft (I6), Village of Barovia & Blood on the Vine, Anna's Asylum/Madhouse (Vampire of the Mists — prison where Anna, an incarnation of Tatyana, met Jander Sunstar), Immol, Teufeldorf, Vallaki, and Krezk. (2) External Demiplanes & AD&D Core — Gryphon Hill (I10, external from Barovia: the Contraption, merge of two demiplanes, and the Alchemist who is Strahd's light side), Mordentshire, Forlorn, Darkon, Invidia, Kartakass, and Sithicus. (3) Beyond the Demiplanes — Vistani travelers from an unknown forge/home across three tasques (Boem, Kaldresh, Manusa) with distinct groups within each; NEVER generalize 'the Vistani' except 'the Vistani know the Mists'; nocturnal dances/stories may be facade; Tarot is practiced by Zarovan (Matriarch: Madam Eva) and others, not all.",
      session_context: contextNotes || "No extra session context provided.",
      entries: rawEntries.map((text, idx) => ({
        entry_number: idx + 1,
        text,
      })),
    };

    // Build batched Decisions API questions (9 calibrated evaluations per entry)
    // Keys strictly match [A-Za-z0-9_-]+; full context is written in `instructions`
    const questions: Record<
      string,
      | {
          type: "choice";
          instructions: string;
          criteria: Record<string, string>;
        }
      | {
          type: "score";
          instructions: string;
          criteria: string[];
        }
      | {
          type: "noul";
          instructions: string;
          criteria: { true_description: string; false_description: string };
        }
    > = {};

    rawEntries.forEach((entryText, idx) => {
      const n = idx + 1;
      const snippet =
        entryText.length > 140 ? `${entryText.slice(0, 137)}...` : entryText;
      const ref = `Entry #${n} ("${snippet}")`;

      questions[`e${idx}_bucket`] = {
        type: "choice",
        instructions: `Considering the Barovia session_context, which campaign triage bucket best classifies ${ref}?`,
        criteria: BUCKET_CRITERIA,
      };

      questions[`e${idx}_peril`] = {
        type: "score",
        instructions: `Considering the session_context (time until dusk, party condition, Mists), rate the Peril & Mist Risk of ${ref} from lowest (1) to highest (10).`,
        criteria: PERIL_RISK_RUBRIC,
      };

      questions[`e${idx}_story`] = {
        type: "score",
        instructions: `Considering the session_context, rate the Story & Relic Leverage (Tarokka, artifacts, key allies, core truths) of ${ref} from lowest (1) to highest (10).`,
        criteria: STORY_LEVERAGE_RUBRIC,
      };

      questions[`e${idx}_resource`] = {
        type: "score",
        instructions: `Considering the session_context (HP, spell slots, healing, gear, remaining daylight), rate the Party & Resource Cost of ${ref} from lowest (1) to highest (10).`,
        criteria: RESOURCE_COST_RUBRIC,
      };

      questions[`e${idx}_moral`] = {
        type: "score",
        instructions: `Considering Barovian factions (Vallaki, Krezk, Vistani, Keepers of the Feather) and party ethics, rate the Faction & Moral Fallout of ${ref} from lowest (1) to highest (10).`,
        criteria: MORAL_FALLOUT_RUBRIC,
      };

      questions[`e${idx}_dusk_trap`] = {
        type: "noul",
        instructions: `Given session_context, does pursuing ${ref} risk exposing the party to nightfall, rising Mists, or being stranded without shelter?`,
        criteria: {
          true_description:
            "Pursuing this lead involves meaningful exposure to dusk, nightfall travel, open Svalich wilds, or Mist drift.",
          false_description:
            "This option stays sheltered, seeks sanctuary, or completes safely before nightfall/Mist hazard.",
        },
      };

      questions[`e${idx}_needs_prep`] = {
        type: "noul",
        instructions: `Given session_context, should the party rest, gather supplies, acquire silvered/holy gear, or run recon before committing to ${ref}?`,
        criteria: {
          true_description:
            "Attempting this immediately risks overextension; preparation, rest, or intel significantly improves odds.",
          false_description:
            "The party can safely act on this right now without prior rest or special gear.",
        },
      };

      questions[`e${idx}_faction_blowback`] = {
        type: "noul",
        instructions: `Does ${ref} risk provoking a Barovian faction (Vallaki authorities, Wachter cultists, Krezk, Vistani, or Keepers of the Feather) or compromising an oath?`,
        criteria: {
          true_description:
            "Creates political entanglement, broken trust, rival suspicion, or serious ethical compromise.",
          false_description:
            "Unlikely to cause meaningful faction hostility or ethical blowback.",
        },
      };

      questions[`e${idx}_tarokka_aligned`] = {
        type: "noul",
        instructions: `Does ${ref} directly advance a Tarokka prophecy reading, holy relic hunt, fated ally, or primary Barovia mystery?`,
        criteria: {
          true_description:
            "Connects meaningfully to Tarokka clues, relics, fated allies, or central plot progression.",
          false_description:
            "Primarily a tactical detour, shelter stop, distraction, or local errand.",
        },
      };

      questions[`e${idx}_temporal_paradox`] = {
        type: "noul",
        instructions: `Given session_context, does ${ref} involve Manusa time travel, Mistway temporal drift, altering past Barovian eras, or timeline paradox risk?`,
        criteria: {
          true_description:
            "Involves crossing a temporal rift, Manusa time-slip, Mistway era shift, memory alteration, or causality paradox risk.",
          false_description:
            "Stays grounded in the present timeline with no temporal drift or paradox exposure.",
        },
      };
    });

    const narrativePrompt = `You are a concise tabletop campaign tactician for an AD&D 1e/2e Ravenloft Gothic horror game.
Canon rules you MUST obey:
- PRIMARY RESOURCE: AD&D 1e/2e Ravenloft (I6, I10, Realm of Terror, Vampire of the Mists, Van Richten's Guides). The 5e module may be used only as a local spatial reference map—it is NOT our canon map or lore.
- Zoom 1 (Barovia — Demiplane of Dread): Primary Ravenloft setting. Strahd von Zarovich is the main NPC—some quotes suggest he may be the land, yet it is 100% his curse. Key AD&D Barovia sites include Anna's Asylum (the Barovian madhouse/prison where Anna—an incarnation of Tatyana—met Jander Sunstar), Castle Ravenloft (I6), Blood on the Vine, Immol, and Teufeldorf.
- Zoom 2 (External Demiplanes & AD&D Core): Gryphon Hill is external to Barovia (site of the Contraption, merge of two demiplanes, and the Alchemist who is Strahd's light side), alongside Mordentshire, Forlorn, Darkon, Invidia, Kartakass, and Sithicus.
- Zoom 3 (Beyond the Demiplanes — Vistani): Travelers from an unknown home/forge divided into three tasques (Boem, Kaldresh, Manusa) with distinct groups inside each. NEVER generalize "the Vistani [do X]" unless saying "the Vistani know the Mists" (never claim they all camp the same way or all read tarot). Nightly dances and stories may be pure facade. Multiple Vistani read Tarot/Tarokka (especially the Zarovan, whose Matriarch is Madam Eva, and certain others), but not all.

Active Preset Lens: ${presetName} (${presetFocus})
Session Context: ${contextNotes || "No extra session notes provided."}

For each numbered entry below, return a JSON array with one object per entry (preserving exact index 0..${rawEntries.length - 1}):
- index: integer matching entry index
- title: short crisp title (4-9 words, title case, no numbering prefix)
- rationale: 1-2 crisp tactical sentences explaining the trade-off given the session context
- watchout: 1 crisp sentence naming the specific hidden catch, Mist/dusk trap, or faction consequence

Entries:
${rawEntries.map((entry, idx) => `[${idx}] ${entry}`).join("\n")}`;

    try {
      const [decisionResult, narrativeInteraction] = await Promise.all([
        clients.decisionsAi.decisions.create({
          model: "gemini-decision-1",
          input: [
            {
              type: "text",
              text: JSON.stringify(structuredPayload, null, 2),
            },
          ],
          questions,
        }),
        clients.textAi.interactions
          .create({
            model: "gemini-4-hydrogen",
            input: narrativePrompt,
            generation_config: {
              thinking_level: "low",
            },
            response_format: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  index: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  rationale: { type: Type.STRING },
                  watchout: { type: Type.STRING },
                },
                required: ["index", "title", "rationale", "watchout"],
              },
            },
          })
          .catch(() => null),
      ]);

      const answers = decisionResult.answers;
      if (!answers) {
        const feedback = (decisionResult as { prompt_feedback?: unknown })
          .prompt_feedback;
        res.status(400).json({
          error:
            "Gemini Decision 1 did not return answers for this input. Check for blocked or empty text.",
          prompt_feedback: feedback ?? null,
        });
        return;
      }

      // Parse optional narrative enrichment if available
      const narrativeMap = new Map<number, NarrativeDraft>();
      if (narrativeInteraction) {
        try {
          const rawJson = extractInteractionJson(narrativeInteraction);
          const cleaned = rawJson
            .replace(/^```json\s*/i, "")
            .replace(/\s*```$/i, "");
          const parsed = JSON.parse(cleaned) as NarrativeDraft[];
          if (Array.isArray(parsed)) {
            for (const item of parsed) {
              if (typeof item.index === "number") {
                narrativeMap.set(item.index, item);
              }
            }
          }
        } catch {
          // If narrative JSON fails to parse, we still have authoritative calibrated scores from gemini-decision-1
        }
      }

      const evaluated = rawEntries.map((rawText, idx) => {
        const bucketAns = answers[`e${idx}_bucket`];
        const perilAns = answers[`e${idx}_peril`];
        const storyAns = answers[`e${idx}_story`];
        const resourceAns = answers[`e${idx}_resource`];
        const moralAns = answers[`e${idx}_moral`];
        const duskAns = answers[`e${idx}_dusk_trap`];
        const prepAns = answers[`e${idx}_needs_prep`];
        const factionAns = answers[`e${idx}_faction_blowback`];
        const tarokkaAns = answers[`e${idx}_tarokka_aligned`];
        const temporalAns = answers[`e${idx}_temporal_paradox`];

        if (
          bucketAns?.type !== "choice" ||
          perilAns?.type !== "score" ||
          storyAns?.type !== "score" ||
          resourceAns?.type !== "score" ||
          moralAns?.type !== "score" ||
          duskAns?.type !== "noul" ||
          prepAns?.type !== "noul" ||
          factionAns?.type !== "noul" ||
          tarokkaAns?.type !== "noul" ||
          temporalAns?.type !== "noul"
        ) {
          throw new Error(
            `Incomplete calibrated decision response for entry #${idx + 1}.`
          );
        }

        const bucketId = (
          bucketAns.choice in BUCKET_ID_TO_NAME
            ? bucketAns.choice
            : "mist_travel"
        ) as BucketId;

        const bucketProbabilities: Record<BucketName, number> = {
          "Immediate Threat":
            Number(bucketAns.probabilities?.immediate_threat ?? 0),
          "Prophecy & Relic":
            Number(bucketAns.probabilities?.prophecy_relic ?? 0),
          "Safe Haven & Ally":
            Number(bucketAns.probabilities?.safe_haven_ally ?? 0),
          "Mist & Travel": Number(bucketAns.probabilities?.mist_travel ?? 0),
          "Dark Bargain": Number(bucketAns.probabilities?.dark_bargain ?? 0),
        };

        // Score criteria has 10 levels (0..9), map expected index cleanly to 1.0..10.0
        const perilRisk = Number(
          Math.max(1, Math.min(10, 1 + perilAns.score)).toFixed(1)
        );
        const storyLeverage = Number(
          Math.max(1, Math.min(10, 1 + storyAns.score)).toFixed(1)
        );
        const resourceCost = Number(
          Math.max(1, Math.min(10, 1 + resourceAns.score)).toFixed(1)
        );
        const moralFallout = Number(
          Math.max(1, Math.min(10, 1 + moralAns.score)).toFixed(1)
        );

        const narrative = narrativeMap.get(idx);
        const fallbackTitle =
          rawText.length > 68 ? `${rawText.slice(0, 65)}...` : rawText;

        // Build factual calibration summary only if text enrichment wasn't returned
        const calibratedNotes: string[] = [];
        if (duskAns.noul >= 0.6)
          calibratedNotes.push(
            `high dusk/Mist exposure (${Math.round(duskAns.noul * 100)}%)`
          );
        if (prepAns.noul >= 0.6)
          calibratedNotes.push(
            `prep strongly advised (${Math.round(prepAns.noul * 100)}%)`
          );
        if (factionAns.noul >= 0.6)
          calibratedNotes.push(
            `faction blowback risk (${Math.round(factionAns.noul * 100)}%)`
          );
        if (tarokkaAns.noul >= 0.6)
          calibratedNotes.push(
            `strong Tarokka alignment (${Math.round(tarokkaAns.noul * 100)}%)`
          );

        return {
          id: `lead-${Date.now()}-${idx + 1}`,
          rawText,
          title: narrative?.title?.trim() || fallbackTitle,
          bucket: BUCKET_ID_TO_NAME[bucketId],
          bucketId,
          bucketConfidence: Number(bucketAns.confidence.toFixed(3)),
          bucketProbabilities,
          scores: {
            perilRisk,
            storyLeverage,
            resourceCost,
            moralFallout,
          },
          scoreConfidences: {
            perilRisk: Number(perilAns.confidence.toFixed(3)),
            storyLeverage: Number(storyAns.confidence.toFixed(3)),
            resourceCost: Number(resourceAns.confidence.toFixed(3)),
            moralFallout: Number(moralAns.confidence.toFixed(3)),
          },
          gates: {
            duskMistTrap: {
              probability: Number(duskAns.noul.toFixed(3)),
              confidence: Number(duskAns.confidence.toFixed(3)),
            },
            needsPrep: {
              probability: Number(prepAns.noul.toFixed(3)),
              confidence: Number(prepAns.confidence.toFixed(3)),
            },
            factionBlowback: {
              probability: Number(factionAns.noul.toFixed(3)),
              confidence: Number(factionAns.confidence.toFixed(3)),
            },
            tarokkaAligned: {
              probability: Number(tarokkaAns.noul.toFixed(3)),
              confidence: Number(tarokkaAns.confidence.toFixed(3)),
            },
            temporalParadox: {
              probability: Number(temporalAns.noul.toFixed(3)),
              confidence: Number(temporalAns.confidence.toFixed(3)),
            },
          },
          rationale:
            narrative?.rationale?.trim() ||
            `Classified under ${BUCKET_ID_TO_NAME[bucketId]} (${Math.round(bucketAns.confidence * 100)}% confidence) with ${perilRisk}/10 peril and ${storyLeverage}/10 story leverage.`,
          watchout:
            narrative?.watchout?.trim() ||
            (calibratedNotes.length > 0
              ? `Key calibrated signals: ${calibratedNotes.join(", ")}.`
              : "Monitor time until sundown and party resource margin before committing."),
        };
      });

      res.json({
        entries: evaluated,
        evaluatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Fast single-question Yes/No Gate powered purely by Gemini Decision 1 (zero output tokens)
  app.post("/api/quick-check", async (req, res) => {
    const clients = getClients();
    if (!clients) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.",
      });
      return;
    }

    const body = req.body as {
      question?: unknown;
      contextNotes?: unknown;
      entries?: unknown;
    };

    const question =
      typeof body.question === "string" ? body.question.trim() : "";
    const contextNotes =
      typeof body.contextNotes === "string" ? body.contextNotes.trim() : "";
    const entries = Array.isArray(body.entries)
      ? body.entries
          .filter((item): item is string => typeof item === "string")
          .map((item) => item.trim())
          .filter(Boolean)
      : [];

    if (!question || question.length < 5) {
      res.status(400).json({
        error: "Enter a clear yes/no campaign question to check.",
      });
      return;
    }

    const payload = {
      campaign_setting:
        "AD&D 1e/2e Ravenloft primary canon (5e used only as local map reference, not our map). Includes Barovia (Strahd's curse, Anna's Asylum where Anna/Tatyana met Jander Sunstar, Immol, Teufeldorf), external Gryphon Hill (Contraption, demiplane merge, the Alchemist as Strahd's light side), AD&D Core domains, and non-generalized Vistani tasques.",
      session_context: contextNotes || "No extra session context provided.",
      active_leads: entries,
    };

    try {
      const result = await clients.decisionsAi.decisions.create({
        model: "gemini-decision-1",
        input: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
        questions: {
          custom_check: {
            type: "noul",
            instructions: `Given the Barovia session_context and active_leads, answer this closed-ended yes/no question: ${question}`,
            criteria: {
              true_description:
                "Yes — the current session context, party readiness, and Barovian risks support an affirmative answer.",
              false_description:
                "No — the current session context, party readiness, or Barovian risks point against an affirmative answer.",
            },
          },
        },
      });

      const answer = result.answers?.custom_check;
      if (answer?.type !== "noul") {
        res.status(400).json({
          error:
            "Gemini Decision 1 did not return a calibrated yes/no answer for this question.",
        });
        return;
      }

      res.json({
        id: `chk-${Date.now()}`,
        question,
        probability: Number(answer.noul.toFixed(3)),
        confidence: Number(answer.confidence.toFixed(3)),
        verdict: answer.noul >= 0.5 ? "Yes" : "No",
        checkedAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Semantic & Multimodal Search/Matching via gemini-embedding-2 (cosine similarity)
  app.post("/api/semantic-match", async (req, res) => {
    const clients = getClients();
    if (!clients) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.",
      });
      return;
    }

    const body = req.body as {
      query?: unknown;
      imageBase64?: unknown;
      imageMimeType?: unknown;
      candidates?: unknown;
    };

    const query = typeof body.query === "string" ? body.query.trim() : "";
    const imageBase64 =
      typeof body.imageBase64 === "string" ? body.imageBase64.trim() : "";
    const imageMimeType =
      typeof body.imageMimeType === "string" &&
      /^image\/(png|jpeg|jpg|webp|gif)$/i.test(body.imageMimeType)
        ? body.imageMimeType
        : "image/jpeg";

    if (!query && !imageBase64) {
      res.status(400).json({
        error:
          "Provide a search query or upload a tarot/map image to match against the Oracle archive.",
      });
      return;
    }

    const rawCandidates = Array.isArray(body.candidates) ? body.candidates : [];
    const candidates = rawCandidates
      .filter(
        (c): c is { id: string; text: string } =>
          Boolean(c) &&
          typeof c === "object" &&
          typeof (c as { id?: unknown }).id === "string" &&
          typeof (c as { text?: unknown }).text === "string" &&
          (c as { text: string }).text.trim().length > 0
      )
      .slice(0, 40);

    if (candidates.length === 0) {
      res.status(400).json({ error: "No candidate entries provided for matching." });
      return;
    }

    try {
      // Build single multimodal or text query content for gemini-embedding-2
      const queryParts: Array<
        { text: string } | { inlineData: { data: string; mimeType: string } }
      > = [];
      if (query) {
        queryParts.push({ text: query });
      }
      if (imageBase64) {
        queryParts.push({
          inlineData: {
            data: imageBase64,
            mimeType: imageMimeType,
          },
        });
      }

      const uncachedCandidates = candidates.filter(
        (c) => !embeddingCache.has(c.text)
      );

      const [queryEmbedRes, candidateEmbedRes] = await Promise.all([
        clients.textAi.models.embedContent({
          model: "gemini-embedding-2",
          contents: [{ parts: queryParts }],
        }),
        uncachedCandidates.length > 0
          ? clients.textAi.models.embedContent({
              model: "gemini-embedding-2",
              contents: uncachedCandidates.map((c) => c.text),
            })
          : Promise.resolve(null),
      ]);

      const queryVector = queryEmbedRes.embeddings?.[0]?.values;
      if (!Array.isArray(queryVector) || queryVector.length === 0) {
        throw new Error("gemini-embedding-2 did not return a query vector.");
      }

      if (candidateEmbedRes?.embeddings) {
        uncachedCandidates.forEach((cand, idx) => {
          const vec = candidateEmbedRes.embeddings?.[idx]?.values;
          if (Array.isArray(vec) && vec.length > 0) {
            if (embeddingCache.size > 400) {
              embeddingCache.clear();
            }
            embeddingCache.set(cand.text, vec);
          }
        });
      }

      const matches = candidates
        .map((cand) => {
          const vec = embeddingCache.get(cand.text);
          const similarity = vec ? cosineSimilarity(queryVector, vec) : 0;
          return {
            id: cand.id,
            similarity: Number(similarity.toFixed(4)),
          };
        })
        .sort((a, b) => b.similarity - a.similarity);

      res.json({
        model: "gemini-embedding-2",
        matches,
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  // Grounded Ravenloft / Vistani / Tarokka / Manusa Lore Research via free-tier gemini-4-hydrogen + Google Search
  app.post("/api/lore-research", async (req, res) => {
    const clients = getClients();
    if (!clients) {
      res.status(503).json({
        error:
          "GEMINI_API_KEY is not configured on the server. Add your key in Settings > Secrets.",
      });
      return;
    }

    const body = req.body as { topic?: unknown; contextNotes?: unknown };
    const topic = typeof body.topic === "string" ? body.topic.trim() : "";
    const contextNotes =
      typeof body.contextNotes === "string" ? body.contextNotes.trim() : "";

    if (!topic || topic.length < 3) {
      res.status(400).json({
        error: "Enter a Ravenloft, Vistani, Tarokka, or Manusa lore topic to research.",
      });
      return;
    }

    const prompt = `Research this tabletop RPG lore and campaign design topic using AD&D 1e/2e Ravenloft as the PRIMARY RESOURCE (I6 Ravenloft, I10 House on Gryphon Hill, Realm of Terror, Vampire of the Mists, Van Richten's Guides). Note: 5e Curse of Strahd may be referenced only as a local spatial locations map—it is NOT our canon map or lore.

Cosmological Zoom Levels & Canon Rules:
- Zoom 1 (Barovia — Demiplane of Dread): Primary setting; Strahd von Zarovich is the central NPC (certain quotes hint he may be the land, yet it is 100% his curse). Includes Castle Ravenloft (I6), Village of Barovia & Blood on the Vine, Anna's Asylum/Madhouse (Vampire of the Mists — prison where Anna, an incarnation of Tatyana, met Jander Sunstar), Immol, and Teufeldorf.
- Zoom 2 (External Demiplanes & AD&D Core): Gryphon Hill (external from Barovia; home of the Contraption, the merge of two demiplanes, and the Alchemist who is Strahd's light side), Mordentshire, Forlorn, Darkon, Invidia, Kartakass, and Sithicus.
- Zoom 3 (Beyond the Demiplanes — Vistani & Tarot): Travelers from an unknown home/forge organized into three tasques (Boem, Kaldresh, Manusa) with distinct groups within each. STRICT RULE: Never make blanket generalizations like "the Vistani [do X]" except "the Vistani know the Mists" (never claim they set up camp the same way or all use Tarot). Nocturnal dances and stories may be pure facade. Multiple Vistani use Tarot/Tarokka (especially Zarovan and others), not all; Madam Eva is Matriarch of the Zarovan.

Topic: ${topic}
Active Campaign Context: ${contextNotes || "AD&D Ravenloft / Barovia campaign."}

Write a concise, well-structured Dungeon Master reference brief (under 320 words) grounded in AD&D 1e/2e canon and obeying every rule above, with:
1. AD&D Canonical Lore & Cosmological Zoom Level
2. Key Locations, NPCs (e.g., Anna/Tatyana, Jander Sunstar, The Alchemist, Zarovan), or Merge Implications
3. Two Concrete Session Hooks (one sentence each)`;

    try {
      const interaction = await clients.textAi.interactions.create({
        model: "gemini-4-hydrogen",
        input: prompt,
        tools: [{ type: "google_search" }],
        generation_config: {
          thinking_level: "low",
        },
      });

      const summary = extractInteractionJson(interaction);
      const sources: Array<{ title: string; url: string }> = [];
      const seenUrls = new Set<string>();

      const steps =
        (interaction as {
          steps?: Array<{
            type?: string;
            result?: unknown;
            content?: unknown;
          }>;
        }).steps ?? [];

      for (const step of steps) {
        if (step.type === "google_search_result") {
          const candidates = Array.isArray(step.result)
            ? step.result
            : Array.isArray(step.content)
              ? step.content
              : [];
          for (const item of candidates) {
            if (item && typeof item === "object") {
              const url = (item as { url?: string; uri?: string }).url || (item as { uri?: string }).uri;
              const title = (item as { title?: string }).title || url;
              if (
                typeof url === "string" &&
                /^https?:\/\//i.test(url) &&
                !seenUrls.has(url)
              ) {
                seenUrls.add(url);
                sources.push({
                  title: typeof title === "string" ? title : url,
                  url,
                });
              }
            }
          }
        }
      }

      if (!summary) {
        throw new Error("No lore brief was returned for this query.");
      }

      res.json({
        topic,
        summary,
        sources: sources.slice(0, 6),
        researchedAt: new Date().toISOString(),
      });
    } catch (err) {
      const { status, message } = extractApiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*splat}", (_req, res) => {
      const indexHtml = path.join(distDir, "index.html");
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send("Build output not found. Run npm run build first.");
      }
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Barovia Ledger server listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
