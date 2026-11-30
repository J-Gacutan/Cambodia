/**
 * Plain-language coastal / mangrove law notes for the screening console.
 * Desk research only — not legal advice. Mirrors Project Context docs/coastal-laws/.
 * Prefer open primary URLs; note mirrors where FAOLEX/ODC can soft-wall.
 */

/** Screen / shortlist cues that select which notes to show in full. */
export type LawContextFlag =
  | "tenure"
  | "legal"
  | "verra"
  | "pond"
  | "converted"
  | "eia";

export type LawTopicId =
  | "jurisdiction"
  | "fisheries"
  | "cfi"
  | "eia"
  | "pa"
  | "carbon"
  | "blockers";

export type LawLink = {
  label: string;
  href: string;
  /** e.g. "local mirror if FAOLEX soft-walls" */
  note?: string;
};

export type LawNote = {
  id: LawTopicId;
  title: string;
  /** One line for the About index (no site / no context). */
  indexLine: string;
  /** Full plain-ESL body when this note is relevant. */
  body: string;
  links: LawLink[];
};

export const LAW_CLAIM_CEILING =
  "Desk research for screening context only — not legal advice. Map flags name rules and gaps; they do not approve or refuse a site.";

export const LAW_PACK_POINTER =
  "Full desk pack: docs/coastal-laws/ (README, screening-blockers, instruments). Unofficial English — check Khmer gazette before counsel use.";

/** Short pointer used on Act / Read / shortlist report. */
export const LAW_ABOUT_POINTER = "See About → Law notes";

/** Hash for About Law notes, optionally scoped by relevance flags and/or topic ids. */
export function lawNotesHref(opts?: {
  flags?: Iterable<LawContextFlag> | null;
  topics?: Iterable<LawTopicId> | null;
} | null): string {
  const flags = opts?.flags ? [...new Set(opts.flags)] : [];
  const topics = opts?.topics ? [...new Set(opts.topics)] : [];
  const params = new URLSearchParams();
  if (flags.length) params.set("r", flags.join(","));
  if (topics.length) params.set("t", topics.join(","));
  const q = params.toString();
  return q ? `#law?${q}` : "#law";
}

/** Map screen context → note ids (simple flags, no heavy module). */
export const CONTEXT_TO_TOPICS: Record<LawContextFlag, LawTopicId[]> = {
  tenure: ["jurisdiction", "pa", "cfi", "blockers"],
  legal: ["pa", "blockers", "jurisdiction"],
  verra: ["carbon", "cfi", "jurisdiction"],
  pond: ["fisheries", "eia", "jurisdiction"],
  converted: ["fisheries", "eia", "jurisdiction"],
  eia: ["eia", "fisheries"]
};

export const LAW_NOTES: LawNote[] = [
  {
    id: "jurisdiction",
    title: "Who leads where (FiA vs MoE)",
    indexLine:
      "FiA/MAFF leads mangroves outside MoE protected areas; MoE leads inside PAs / Ramsar / coastal NPAs.",
    body:
      "Outside Ministry of Environment (MoE) protected areas, mangroves and inundated forest sit mainly under the Fisheries Administration (FiA / MAFF) via the fisheries laws. Inside protected areas, Ramsar sites, or coastal national protected areas, MoE rules (ENR Code zoning) lead. Overlap is common — expect FiA and/or MoE as the lead counterpart depending on the site.",
    links: [
      {
        label: "Law on Fisheries 2025 (FAOLEX EN PDF)",
        href: "https://faolex.fao.org/docs/pdf/cam238894E.pdf"
      },
      {
        label: "ENR Code 2023 (MoE EN PDF)",
        href: "https://www.moe.gov.kh/wp-content/uploads/2024/07/Code-on-Environment-and-Natural-Resources.pdf"
      },
      {
        label: "Forestry Law 2002 — flooded-forest carve-out (CDC)",
        href: "https://cdc.gov.kh/wp-content/uploads/2022/04/LAW-ON-FORESTRY_020930-.pdf"
      }
    ]
  },
  {
    id: "fisheries",
    title: "Fisheries Law 2025 — clear, occupy, restore",
    indexLine:
      "Clearing or occupying mangrove is banned; reforestation / natural regeneration is supported (desk Arts. 25–26).",
    body:
      "The 2025 Law on Fisheries (desk citation: FAOLEX English Arts. 25–26) hard-bans clearing or occupying mangrove and inundated forest, and calls for protecting flooded mangrove areas through reforestation or natural regeneration. Conversion and informal land claims in the mangrove domain face statutory gates.",
    links: [
      {
        label: "Law on Fisheries 2025 (FAOLEX EN PDF)",
        href: "https://faolex.fao.org/docs/pdf/cam238894E.pdf",
        note: "Unofficial English; re-confirm if PDF access flakes"
      }
    ]
  },
  {
    id: "cfi",
    title: "Community fisheries — no outside contracts (Art. 12)",
    indexLine:
      "CFi areas bar external agreements in the fishing area — structure with MAFF/FiA, not a CFi-only contract.",
    body:
      "In a Community Fishery (CFi) area, the Sub-Decree (local PDF Art. 12) bars agreements with outside persons or entities in the fishing area — even for research. Structure any pathway with MAFF/FiA written authorization; do not treat a CFi committee-only contract as enough.",
    links: [
      {
        label: "CFi Sub-Decree (FAOLEX PDF)",
        href: "https://faolex.fao.org/docs/pdf/cam85864.pdf",
        note: "Prefer local pack mirror if FAOLEX soft-walls"
      },
      {
        label: "Royal Decree on Community Fisheries (FAOLEX)",
        href: "https://faolex.fao.org/docs/pdf/cam82965.pdf"
      },
      {
        label: "Landesa Blue Carbon Assessment (secondary)",
        href: "https://www.landesa.org/wp-content/uploads/Blue-Carbon-Assessment-Cambodia-Report-Case-Study.pdf"
      }
    ]
  },
  {
    id: "eia",
    title: "EIA for flooded and coastal forest",
    indexLine:
      "Flooded and coastal forests — all sizes — need IEIA/EIA under Sub-Decree 72; Prakas 3591 clocks are secondary.",
    body:
      "Sub-Decree 72 lists flooded and coastal forests at all sizes for IEIA/EIA screening. Prakas 3591 (2025) sets active review clocks (secondary: about 30 / 60 / 90 working days). Do not auto-exempt planting or earthworks from that check.",
    links: [
      {
        label: "Sub-Decree 72 on EIA Process (FAOLEX)",
        href: "https://faolex.fao.org/docs/pdf/cam27446.pdf"
      },
      {
        label: "EPNRM Law 1996 — EIA chapter (FAOLEX)",
        href: "https://faolex.fao.org/docs/pdf/cam19300.pdf"
      }
    ]
  },
  {
    id: "pa",
    title: "Protected-area zoning (ENR / former PA Law)",
    indexLine:
      "Core / conservation zones constrain planting; this pack has no MoE core GIS — Legal stop stays not assessed.",
    body:
      "MoE protected areas use zone classes (core, conservation, sustainable use, community). Core / conservation zones are the hard legal constraint for planting claims. This pack has no official MoE core-zone map yet — so Legal stop stays not assessed. A WDPA or Ramsar outline is CAUTION context only, not a clearance.",
    links: [
      {
        label: "ENR Code 2023 (MoE EN PDF)",
        href: "https://www.moe.gov.kh/wp-content/uploads/2024/07/Code-on-Environment-and-Natural-Resources.pdf"
      },
      {
        label: "Protected Areas Law 2008 (CDC)",
        href: "https://cdc.gov.kh/wp-content/uploads/2022/05/LAW-ON-NATURE-PROTECTION-AREA-PROTECTED-AREAS-LAW_080104_080104-.pdf"
      }
    ]
  },
  {
    id: "carbon",
    title: "Carbon, NDC 3.0, and Article 6",
    indexLine:
      "Blue carbon is not a standalone NDC mitigation line; Art. 6 Manual / Verra overlap are context flags only.",
    body:
      "Blue carbon is not a standalone mitigation line in NDC 3.0 (mangroves appear in coastal adaptation measures). Carbon title is largely uncodified; MoE’s Article 6 Operations Manual (2024) sets a positive-list / authorization path and a sovereign claim on mitigation outcomes. Decide voluntary market vs Article 6.2 early; overlapping Verra outlines on the map are double-count context, not permission.",
    links: [
      {
        label: "Cambodia NDC 3.0 (UNFCCC)",
        href: "https://unfccc.int/sites/default/files/2025-08/Cambodia-NDC%203.0_0.pdf"
      },
      {
        label: "Article 6 Operations Manual (MoE EN)",
        href: "https://www.moe.gov.kh/wp-content/uploads/2024/01/Article-6-OM_EN.pdf"
      },
      {
        label: "Updated NDC 2020 (UNFCCC)",
        href: "https://unfccc.int/sites/default/files/NDC/2022-06/20201231_NDC_Update_Cambodia.pdf"
      }
    ]
  },
  {
    id: "blockers",
    title: "Screening blockers still open",
    indexLine:
      "No post-2023 core-zone GIS or national CFi layer; tenure stays CAUTION — do not unlock STOP (legal) from these notes.",
    body:
      "No authoritative post-2023 four-zone / core GIS; no validated national CFi boundary layer; abandoned pond tenure can be unclear; EIA annex detail for restoration vs earthworks is partly Khmer-only. Tenure and rights therefore stay CAUTION — never unlock STOP (legal) from these notes alone.",
    links: [
      {
        label: "Land Law 2001 (CDC)",
        href: "https://cib-cdc.gov.kh/media/2025/04/1.-Land-Law-2001-EN.pdf"
      },
      {
        label: "ELC Sub-Decree 146 (CDC)",
        href: "https://cdc.gov.kh/wp-content/uploads/2022/04/SUB-DECREE-146-ON-ECONOMIC-LAND-CONCESSIONS_051227-.pdf"
      }
    ]
  }
];

export const LAW_NOTE_BY_ID: Record<LawTopicId, LawNote> = Object.fromEntries(
  LAW_NOTES.map((n) => [n.id, n])
) as Record<LawTopicId, LawNote>;

const FLAG_SET = new Set<string>([
  "tenure",
  "legal",
  "verra",
  "pond",
  "converted",
  "eia"
]);

export function parseLawContextFlags(raw: string | null | undefined): LawContextFlag[] {
  if (!raw) return [];
  const out: LawContextFlag[] = [];
  for (const part of raw.split(",")) {
    const key = part.trim().toLowerCase();
    if (FLAG_SET.has(key) && !out.includes(key as LawContextFlag)) {
      out.push(key as LawContextFlag);
    }
  }
  return out;
}

const TOPIC_SET = new Set<string>(LAW_NOTES.map((n) => n.id));

export function parseLawTopics(raw: string | null | undefined): LawTopicId[] {
  if (!raw) return [];
  const out: LawTopicId[] = [];
  for (const part of raw.split(",")) {
    const key = part.trim().toLowerCase();
    if (TOPIC_SET.has(key) && !out.includes(key as LawTopicId)) {
      out.push(key as LawTopicId);
    }
  }
  return out;
}

export function topicsForFlags(flags: LawContextFlag[]): LawTopicId[] {
  const ids = new Set<LawTopicId>();
  for (const flag of flags) {
    for (const id of CONTEXT_TO_TOPICS[flag]) ids.add(id);
  }
  return LAW_NOTES.map((n) => n.id).filter((id) => ids.has(id));
}

/** Resolve notes for About: empty → index mode; else filtered detail. */
export function resolveLawNotes(opts: {
  flags?: LawContextFlag[];
  topics?: LawTopicId[];
}): { mode: "index" | "detail"; notes: LawNote[]; flags: LawContextFlag[]; topics: LawTopicId[] } {
  const flags = opts.flags ?? [];
  const topics = opts.topics ?? [];
  const want = new Set<LawTopicId>([...topicsForFlags(flags), ...topics]);
  if (want.size === 0) {
    return { mode: "index", notes: LAW_NOTES, flags, topics };
  }
  return {
    mode: "detail",
    notes: LAW_NOTES.filter((n) => want.has(n.id)),
    flags,
    topics: LAW_NOTES.map((n) => n.id).filter((id) => want.has(id))
  };
}

/** Map shortlist / caution driver ids onto law context flags. */
export function flagsFromDrivers(
  drivers: Iterable<"tenure" | "verra" | "pond" | "converted" | "tidal" | "elevation">
): LawContextFlag[] {
  const out: LawContextFlag[] = [];
  for (const d of drivers) {
    if (d === "tenure" && !out.includes("tenure")) out.push("tenure");
    if (d === "verra" && !out.includes("verra")) out.push("verra");
    if (d === "pond" && !out.includes("pond")) out.push("pond");
    if (d === "converted" && !out.includes("converted")) out.push("converted");
  }
  return out;
}
