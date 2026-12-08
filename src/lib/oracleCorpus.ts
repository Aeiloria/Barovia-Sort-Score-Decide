export type LoreCategory =
  | "Barovia & Curse"
  | "Gryphon Hill & Demiplanes"
  | "Vistani Tasques & Home"
  | "Zarovan & Tarot"
  | "Manusa & Time Travel";

export interface OracleCorpusEntry {
  id: string;
  zoomLevel: 1 | 2 | 3;
  title: string;
  category: LoreCategory;
  subtitle: string;
  summary: string;
  hookPrompt: string;
}

export const ORACLE_CORPUS: OracleCorpusEntry[] = [
  // ZOOM 1: BAROVIA — PRIMARY DEMIPLANE OF DREAD (AD&D 1e/2e PRIMARY CANON)
  {
    id: "strahd-curse-and-land",
    zoomLevel: 1,
    title: "Strahd von Zarovich — The Curse & The Land",
    category: "Barovia & Curse",
    subtitle: "AD&D I6 · Primary NPC of Barovia (Demiplane of Dread)",
    summary:
      "Barovia is a Demiplane of Dread and the primary Ravenloft setting (AD&D 1e/2e primary resource; 5e usable only as a reference locations map, not our canon map). Strahd von Zarovich is its central NPC—certain quotes hint he may be the land, yet Barovia is 100% his curse.",
    hookPrompt:
      "Test whether Strahd von Zarovich's curse reacts directly to weather and borders when the party crosses the valley",
  },
  {
    id: "annas-asylum-jander",
    zoomLevel: 1,
    title: "Anna's Asylum — Where Anna (Tatyana) Met Jander Sunstar",
    category: "Barovia & Curse",
    subtitle: "AD&D 2e · Vampire of the Mists · Barovian Madhouse / Prison",
    summary:
      "The bleak Barovian asylum where Anna—an incarnation of Tatyana—was imprisoned as a patient and met the elven vampire Jander Sunstar. A haunted crucible of fractured memory, devotion, and Strahd's relentless curse.",
    hookPrompt:
      "Search the barred upper ward of Anna's Asylum where Anna (Tatyana) was imprisoned and met Jander Sunstar",
  },
  {
    id: "castle-ravenloft-i6",
    zoomLevel: 1,
    title: "Castle Ravenloft & The Blood on the Vine (I6)",
    category: "Barovia & Curse",
    subtitle: "AD&D 1e · Pillarstone Spire & Eastern Barovia",
    summary:
      "The classic AD&D I6 stronghold looming above the Village of Barovia and the Blood on the Vine tavern—housing Sergei's crypt, the Heart of Sorrow's predecessors, and the Tome of Strahd.",
    hookPrompt:
      "Scout the eastern village and Castle Ravenloft's lower overlooks using AD&D I6 blueprints",
  },
  {
    id: "immol-teufeldorf-barovia",
    zoomLevel: 1,
    title: "Immol & Teufeldorf — Expanded AD&D Barovia",
    category: "Barovia & Curse",
    subtitle: "AD&D 2e · Balinok Foothills & Annexed Gundarak",
    summary:
      "Southern Barovian towns from AD&D's full Core geography—omitted from the compressed 5e map—linking Barovia's mountain passes to Forlorn and Invidia.",
    hookPrompt:
      "Follow leads south to Immol and Teufeldorf where AD&D Barovia borders Forlorn and Invidia",
  },
  {
    id: "tarokka-the-artifact",
    zoomLevel: 1,
    title: "The Artifact (Sunsword, Holy Symbol & Tome)",
    category: "Barovia & Curse",
    subtitle: "AD&D I6 · Relics Bound to Strahd's Curse",
    summary:
      "Tangible AD&D Ravenloft relics capable of piercing Barovia's darkness—the Sunsword, Holy Symbol of Ravenkind, and the Tome of Strahd recording the blood-oath of 351 BC.",
    hookPrompt:
      "Recover a foretold Barovian relic hidden beneath ruined stones before Strahd's agents claim it",
  },

  // ZOOM 2: EXTERNAL DEMIPLANES & AD&D CORE — GRYPHON HILL, MORDENTSHIRE, FORLORN, DARKON, INVIDIA, SITHICUS
  {
    id: "gryphon-hill-contraption",
    zoomLevel: 2,
    title: "Gryphon Hill & The Contraption (I10)",
    category: "Gryphon Hill & Demiplanes",
    subtitle: "AD&D 1e I10 · External from Barovia · Merge of Two Demiplanes",
    summary:
      "Gryphon Hill lies external from Barovia—site of the Contraption (the Apparatus) whose activation triggered the merge of two demiplanes and fractured boundaries across Mordentshire and Barovia.",
    hookPrompt:
      "Investigate the Contraption beneath Gryphon Hill to measure how the merge of the two demiplanes is distorting border roads",
  },
  {
    id: "the-alchemist-light-side",
    zoomLevel: 2,
    title: "The Alchemist — Strahd's Light Side",
    category: "Gryphon Hill & Demiplanes",
    subtitle: "AD&D 1e I10 · Encountered at Gryphon Hill during the Merge",
    summary:
      "Met on Gryphon Hill outside Barovia in the wake of the Contraption: the Alchemist embodies Strahd von Zarovich's light side, separated yet hauntingly bound to the curse anchoring Barovia.",
    hookPrompt:
      "Consult the Alchemist (Strahd's light side) at Gryphon Hill on whether restoring the split would break or deepen the curse",
  },
  {
    id: "mordentshire-heather-house",
    zoomLevel: 2,
    title: "Mordentshire & Heather House",
    category: "Gryphon Hill & Demiplanes",
    subtitle: "AD&D 1e/2e · Coastal Mordent Below Gryphon Hill",
    summary:
      "The fog-wrapped coastal town beneath Gryphon Hill—marked by sea cliffs, ancestral hauntings, and survivors who witnessed the night two demiplanes collided.",
    hookPrompt:
      "Inspect parish logs in Mordentshire and Heather House for clues to the Contraption's builders",
  },
  {
    id: "forlorn-tristenoira",
    zoomLevel: 2,
    title: "Forlorn & Castle Tristenoira",
    category: "Gryphon Hill & Demiplanes",
    subtitle: "AD&D 2e · Highland Domain Across Southern Barovia",
    summary:
      "Tristen ApBlanc's haunted highland domain bordering Barovia across the southern Balinoks, famed for time-slipping halls inside Castle Tristenoira and roaming goblyns.",
    hookPrompt:
      "Cross the southern Balinok pass from Immol into Forlorn to study Castle Tristenoira's temporal echoes",
  },
  {
    id: "domain-darkon",
    zoomLevel: 2,
    title: "Darkon & Castle Avernus",
    category: "Gryphon Hill & Demiplanes",
    subtitle: "AD&D 2e · Azalin Rex & The Shroud of Memory",
    summary:
      "A major northern Core demiplane ruled by Strahd's rival Azalin Rex, where outsiders gradually lose memories of their homeland and adopt false pasts.",
    hookPrompt:
      "Cross a Mistway beyond Barovia into Darkon's borderlands to compare Azalin Rex's records of the Contraption",
  },
  {
    id: "invidia-sithicus-core",
    zoomLevel: 2,
    title: "Invidia & Sithicus — Southern Core Neighbors",
    category: "Gryphon Hill & Demiplanes",
    subtitle: "AD&D 2e · Castle Hunadora & Nedragaard Keep",
    summary:
      "Southern Core domains beyond Teufeldorf and the Gundar River—Invidia's volatile borderlands and Lord Soth's twilight forests of Sithicus.",
    hookPrompt:
      "Follow border rumors from Teufeldorf across the Gundar River into Invidia and toward Sithicus",
  },
  {
    id: "domain-kartakass",
    zoomLevel: 2,
    title: "Kartakass & Skald",
    category: "Gryphon Hill & Demiplanes",
    subtitle: "AD&D 2e · External Forest Demiplane of Bards & Wolfweres",
    summary:
      "An external forest demiplane bordering the Mistways where stagecraft, ambition, and predatory wolfweres intertwine. Select Boem or Kaldresh caravans occasionally trade along its crossroads.",
    hookPrompt:
      "Trade Barovian rumors at a Skald tavern in Kartakass for sightings of shifting Mist borders",
  },

  // ZOOM 3: BEYOND THE DEMIPLANES — VISTANI TRAVELERS, THREE TASQUES, ZAROVAN & TAROT
  {
    id: "vistani-unknown-forge",
    zoomLevel: 3,
    title: "The Unknown Forge / Home & Three Tasques",
    category: "Vistani Tasques & Home",
    subtitle: "Travelers from beyond the Demiplanes · Boem, Kaldresh, Manusa",
    summary:
      "The Vistani are travelers from an unknown 'forge' or home outside the Demiplanes of Dread, organized across three tasques (Boem, Kaldresh, Manusa) with distinct groups inside each. Never generalize 'the Vistani'—not even how camps are pitched—save for one truth: the Vistani know the Mists.",
    hookPrompt:
      "Identify which tasque and specific tribe leads an approaching caravan before making assumptions about their customs",
  },
  {
    id: "vistani-nightly-facade",
    zoomLevel: 3,
    title: "Nocturnal Dance & Stories — Authentic or Facade?",
    category: "Vistani Tasques & Home",
    subtitle: "Firelight performances across certain caravans",
    summary:
      "Many Vistani perform dances and tell stories at night around campfires, yet whether this nocturnal display is heartfelt custom or pure facade to mask deeper purposes remains unknown.",
    hookPrompt:
      "Attend a caravan's evening stories and dance while watching closely for subtle signs of whether the performance is facade",
  },
  {
    id: "madam-eva-zarovan",
    zoomLevel: 3,
    title: "Madam Eva — Matriarch of the Zarovan",
    category: "Zarovan & Tarot",
    subtitle: "Zarovan Tribe (Manusa Tasque) · Tarot & Tarokka Reader",
    summary:
      "Matriarch of the Zarovan tribe. Multiple Vistani utilize Tarot/Tarokka—most famously the Zarovan and select other groups, though never all Vistani—and Madam Eva's spreads pierce Barovia's curse and shifting Mistways.",
    hookPrompt:
      "Seek a Tarot reading from Madam Eva, Matriarch of the Zarovan, to test how the Gryphon Hill merge altered fate",
  },
  {
    id: "manusa-tasque",
    zoomLevel: 3,
    title: "The Manusa Tasque (Zarovan & Canjar)",
    category: "Manusa & Time Travel",
    subtitle: "One of the three tasques · Seers & Mist-navigators",
    summary:
      "One of the three Vistani tasques, encompassing distinct groups such as the Zarovan and Canjar. Known among outsiders for Sight, Tarot mastery among Zarovan readers, and navigating temporal Mistways.",
    hookPrompt:
      "Seek counsel from a Zarovan or Canjar elder within the Manusa tasque to chart a temporal Mistway",
  },
  {
    id: "tarokka-the-mists",
    zoomLevel: 3,
    title: "The Mists (Tarot High Deck)",
    category: "Zarovan & Tarot",
    subtitle: "Hidden borders, unknown origins, and veiled journeys",
    summary:
      "Signifies paths that cannot be mapped by road or compass—the Mistways only the Vistani truly know, sudden shifts between demiplanes, or crossings into earlier eras.",
    hookPrompt:
      "Follow a thinning ribbon of silver Mist that whispers with voices from an earlier century",
  },
  {
    id: "tarokka-the-seer",
    zoomLevel: 3,
    title: "The Seer (Tarot High Deck)",
    category: "Zarovan & Tarot",
    subtitle: "Prophetic clarity bought at a steep price",
    summary:
      "Points toward a Zarovan Tarot reader, blind prophet, or time-lost scholar holding insight into Strahd's curse or the fracture left by Gryphon Hill's Contraption.",
    hookPrompt:
      "Track down an oracle who remembers both halves of the demiplane merge before it occurred",
  },
  {
    id: "tarokka-the-darklord",
    zoomLevel: 3,
    title: "The Darklord (Tarot High Deck)",
    category: "Zarovan & Tarot",
    subtitle: "Obsession, dread authority, and inescapable curses",
    summary:
      "Marks the shadow of a demiplane's prisoner-ruler—Strahd von Zarovich bound to Barovia's curse, or his fractured reflection encountered through Gryphon Hill.",
    hookPrompt:
      "Exploit a brief lapse in Strahd's attention while his curse pulls toward a recurring anniversary",
  },
  {
    id: "tarokka-the-tempter",
    zoomLevel: 3,
    title: "The Tempter (Tarot High Deck)",
    category: "Zarovan & Tarot",
    subtitle: "Dark bargains, seduction, and compromised oaths",
    summary:
      "Warns of power offered with hidden shackles: Amber Temple vestiges, Vallaki political pacts, or temporal bargains trading present memories for a jump into the past.",
    hookPrompt:
      "Refuse or renegotiate a tempting bargain that demands a party member's memories as toll",
  },
  {
    id: "tarokka-the-marionette",
    zoomLevel: 3,
    title: "The Marionette (Tarot High Deck)",
    category: "Zarovan & Tarot",
    subtitle: "Strings pulled from afar, facades, and repeating loops",
    summary:
      "Reveals hidden manipulation—whether a political pawn in Vallaki, an engineered facade at a roadside camp, or a soul repeating the same cycle across lifetimes.",
    hookPrompt:
      "Uncover who is pulling the strings behind Vallaki's decrees before dusk falls",
  },
  {
    id: "tarokka-the-ghost",
    zoomLevel: 3,
    title: "The Ghost (Tarot High Deck)",
    category: "Zarovan & Tarot",
    subtitle: "Unfinished history, temporal echoes, and revenant oaths",
    summary:
      "Signals echoes of the dead bleeding into the present: the Order of the Silver Dragon at Argynvostholt, Tatyana's lingering memory, or apparitions from 351 BC.",
    hookPrompt:
      "Commune with a revenant knight of Argynvostholt to learn how the valley looked before Strahd's curse fell",
  },
  {
    id: "barovia-351-wedding",
    zoomLevel: 3,
    title: "351 BC — The Wedding Night Fracture",
    category: "Manusa & Time Travel",
    subtitle: "Origin point of Strahd von Zarovich's curse",
    summary:
      "The pivotal night Sergei and Tatyana's wedding ended in blood and the Mists first sealed Barovia as Strahd's curse. Time-slips to this nexus carry extreme paradox risk.",
    hookPrompt:
      "Step through a Manusa time-slip toward 351 BC Castle Ravenloft on the eve of the wedding",
  },
  {
    id: "mistway-drift",
    zoomLevel: 3,
    title: "Shifting Mistways & Temporal Drift",
    category: "Manusa & Time Travel",
    subtitle: "Why the Vistani know the Mists better than outsiders",
    summary:
      "Traveling the Mists without someone who truly knows them can deposit outsiders days, decades, or demiplanes off course—especially after disruptions like Gryphon Hill's merge.",
    hookPrompt:
      "Negotiate Mist-passage with a caravan guide rather than risking temporal drift alone",
  },
];
