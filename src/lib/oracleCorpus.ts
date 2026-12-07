export type LoreCategory =
  | "Tarokka High Deck"
  | "Manusa & Time Travel"
  | "Vistani & Oracle"
  | "Ravenloft Domain"
  | "Barovia Relic & Site";

export interface OracleCorpusEntry {
  id: string;
  title: string;
  category: LoreCategory;
  subtitle: string;
  summary: string;
  hookPrompt: string;
}

export const ORACLE_CORPUS: OracleCorpusEntry[] = [
  {
    id: "manusa-tasque",
    title: "The Manusa Tasque",
    category: "Manusa & Time Travel",
    subtitle: "Vistani tribe of seers, mystics, and Mist-walkers",
    summary:
      "The rarest and most revered Vistani tasque, known for possessing the Sight, prophetic Tarokka mastery, and the power to guide caravans through temporal rifts and shifting Mistways across the Domains of Dread.",
    hookPrompt:
      "Seek an audience with a Manusa raunie to chart a Mistway before the temporal tide closes",
  },
  {
    id: "madam-eva-time-sight",
    title: "Madam Eva's Temporal Reading",
    category: "Vistani & Oracle",
    subtitle: "Seer of Tser Pool Encampment",
    summary:
      "Ageless Vistani oracle who reads past, present, and unwritten futures through the Tarokka deck. Her counsel binds mortals to fated relics and warns when Barovia's repeating tragedy begins to fracture.",
    hookPrompt:
      "Return to Tser Pool for a second Tarokka reading to test whether recent choices altered fate",
  },
  {
    id: "tarokka-the-mists",
    title: "The Mists (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Unexpected journeys, hidden borders, and veiled truths",
    summary:
      "Signifies journeys that cannot be mapped by compass or road—Mistways opening to other Ravenloft domains, sudden displacement across centuries, or secrets shrouded in silver fog.",
    hookPrompt:
      "Follow a thinning ribbon of silver Mist that whispers with voices from an earlier century",
  },
  {
    id: "tarokka-the-seer",
    title: "The Seer (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Inspiration, prophecy, and perilous clarity",
    summary:
      "Represents insight bought at a price: an oracle, prophet, or time-lost scholar holding knowledge of Strahd's true weakness or the fracture point in a repeating Barovian cycle.",
    hookPrompt:
      "Track down a blind oracle in Krezk who remembers events that have not yet occurred",
  },
  {
    id: "tarokka-the-darklord",
    title: "The Darklord (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Obsession, dread authority, and inescapable cycles",
    summary:
      "Marks the shadow of a domain's prisoner-ruler—Strahd von Zarovich in Barovia or Azalin Rex in Darkon—bound to replay their defining tragedy across eternal generations.",
    hookPrompt:
      "Exploit a brief lapse in Strahd's scrying while the Darklord attends a recurring anniversary ritual",
  },
  {
    id: "tarokka-the-raven",
    title: "The Raven (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Hidden allies, quiet warnings, and Keepers of the Feather",
    summary:
      "A sign of covert protection and watchful messengers. Points toward the Martikov wereravens, secret caches, and safe passage when open roads are watched.",
    hookPrompt:
      "Follow a silver-feathered raven delivering a coded warning from the Keepers of the Feather",
  },
  {
    id: "tarokka-the-tempter",
    title: "The Tempter (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Dark bargains, seduction, and compromised oaths",
    summary:
      "Warns of power offered with hidden shackles: Amber Temple vestiges, political pacts in Vallaki, or a Manusa bargain that trades memories of the present for a jump into the past.",
    hookPrompt:
      "Negotiate a perilous bargain with an Amber vestige promising safe passage through a closed Mistway",
  },
  {
    id: "tarokka-the-marionette",
    title: "The Marionette (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Strings pulled from afar, doppelgangers, and fate loops",
    summary:
      "Reveals hidden manipulation—a faction leader acting as a pawn, a clockwork construct, or a soul trapped repeating the same choices across reincarnated lifetimes.",
    hookPrompt:
      "Uncover who is pulling the strings behind Vallaki's festival decrees before dusk falls",
  },
  {
    id: "tarokka-the-artifact",
    title: "The Artifact (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Sunsword, Holy Symbol of Ravenkind, and Tome of Strahd",
    summary:
      "Anchors the party to tangible relics capable of breaking darkness—holy symbols, sentient sunlight blades, or chronomantic Vistani talismans that survive timeline resets.",
    hookPrompt:
      "Recover a foretold relic hidden beneath ruined stones before rival agents claim it",
  },
  {
    id: "tarokka-the-ghost",
    title: "The Ghost (High Deck)",
    category: "Tarokka High Deck",
    subtitle: "Unfinished history, temporal echoes, and revenant oaths",
    summary:
      "Signals echoes of the dead bleeding into the present: the Order of the Silver Dragon at Argynvostholt, Tatyana's lingering memory, or apparitions replaying the night Barovia fell.",
    hookPrompt:
      "Commune with a revenant knight of Argynvostholt to learn how the valley looked before the Mists closed",
  },
  {
    id: "barovia-351-wedding",
    title: "351 BC — The Wedding Night Fracture",
    category: "Manusa & Time Travel",
    subtitle: "Origin point of Barovia's curse",
    summary:
      "The pivotal night Sergei and Tatyana's wedding ended in blood and the Mists first swallowed Barovia. Time-traveling PCs or Manusa seers drawn to this nexus risk severe temporal paradox.",
    hookPrompt:
      "Step through a Manusa time-slip into Castle Ravenloft on the eve of the 351 BC wedding",
  },
  {
    id: "mistway-drift",
    title: "Shifting Mistways & Temporal Drift",
    category: "Manusa & Time Travel",
    subtitle: "Non-linear travel between Ravenloft domains and eras",
    summary:
      "Traveling the Mists without a Vistani guide can deposit travelers days, decades, or domains off course. Even trusted Mistways shift whenever a Darklord's torment intensifies.",
    hookPrompt:
      "Risk an uncharted Mistway shortcut knowing time may pass unevenly upon emerging",
  },
  {
    id: "apparatus-time-anchor",
    title: "Chronomantic Anchor & Paradox Debt",
    category: "Manusa & Time Travel",
    subtitle: "Preserving memory and causality across jumps",
    summary:
      "Altering a fixed event in Ravenloft invites correction from the Dark Powers—erased allies, doubled relics, or fractured memories unless anchored by a Tarokka focus or Vistani blood oath.",
    hookPrompt:
      "Bind the party's memories to a silver Tarokka talisman before crossing an unstable time rift",
  },
  {
    id: "vistani-evil-eye",
    title: "Vistani Curse & Blessing of Passage",
    category: "Vistani & Oracle",
    subtitle: "Hospitality law and spoken fate",
    summary:
      "Vistani honor guest-right fiercely; earning a raunie's blessing grants safe road passage through the Mists, while betraying a caravan invites an enduring spoken curse.",
    hookPrompt:
      "Honor Vistani hospitality law at the river camp to earn safe-conduct tokens through the Mists",
  },
  {
    id: "domain-darkon",
    title: "Darkon & The Shroud of Memory",
    category: "Ravenloft Domain",
    subtitle: "Azalin Rex's fractured realm of forgotten pasts",
    summary:
      "A neighboring Ravenloft domain where outsiders slowly lose memories of their homeland and adopt false pasts. Rumors speak of the Hour of Ascension shattering Darkon's borders into the Mists.",
    hookPrompt:
      "Cross a Mistway into Darkon's borderlands to consult a Kargatane archive on temporal rifts",
  },
  {
    id: "domain-kartakass",
    title: "Kartakass & The Wolf-Sung Woods",
    category: "Ravenloft Domain",
    subtitle: "Domain of rival bards, wolfweres, and stagecraft",
    summary:
      "A theatrical forest domain bordering the Mistways where ambition, music, and predatory wolfweres intertwine. Vistani caravans frequently trade lore and rare strings along its roads.",
    hookPrompt:
      "Trade Barovian rumors at a Kartakass crossroads tavern for a map of stable Vistani Mistways",
  },
  {
    id: "amber-temple-vaults",
    title: "The Amber Temple Vaults",
    category: "Barovia Relic & Site",
    subtitle: "Frozen mountain archive of forbidden lore and dark vestiges",
    summary:
      "An ancient library carved into Mount Ghakis containing forbidden spells, true histories of Barovia's fall, and sarcophagi housing manipulative entities eager to bargain.",
    hookPrompt:
      "Brave Tsolenka Pass to search the Amber Temple library for rituals that stabilize time rifts",
  },
  {
    id: "old-bonegrinder-mill",
    title: "Old Bonegrinder & Dream Pastries",
    category: "Barovia Relic & Site",
    subtitle: "Night hag coven along the Old Svalich Road",
    summary:
      "A crooked stone windmill haunted by night hags who trade hallucinatory dream pastries for Barovian souls and children. Dangerous at dusk without full party resources.",
    hookPrompt:
      "Reconnoiter Old Bonegrinder at daylight to rescue captives without alerting the full coven",
  },
];
