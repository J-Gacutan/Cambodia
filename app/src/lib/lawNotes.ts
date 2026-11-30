/**
 * Plain-language coastal / mangrove law notes for the screening console.
 * Desk research only — not legal advice. Content mirrors the Project Context
 * pack under docs/coastal-laws/ (do not invent statute).
 */

export type LawNote = {
  title: string;
  body: string;
};

/** One-line claim ceiling — matches offer memo: flags are context, not approvals. */
export const LAW_CLAIM_CEILING =
  "These notes are desk research for screening context. Map flags name rules and gaps; they do not approve or refuse a site, and they are not legal advice.";

/** Short pointer for Act / reports (absolute Context pack path on this Mac). */
export const LAW_PACK_POINTER =
  "Full notes live in the Project Context pack: docs/coastal-laws/ (README, screening-blockers, instruments). Unofficial English translations — check Khmer gazette before counsel use.";

/** About accordion + Act box — same facts, plain ESL. */
export const LAW_NOTES: LawNote[] = [
  {
    title: "Who leads where (FiA vs MoE)",
    body:
      "Outside Ministry of Environment (MoE) protected areas, mangroves and inundated forest sit mainly under the Fisheries Administration (FiA / MAFF) via the fisheries laws. Inside protected areas, Ramsar sites, or coastal national protected areas, MoE rules (ENR Code zoning) lead. Overlap is common — expect FiA and/or MoE as the lead counterpart depending on the site."
  },
  {
    title: "Fisheries Law 2025 — clear, occupy, restore",
    body:
      "The 2025 Law on Fisheries (desk citation: FAOLEX English Arts. 25–26) hard-bans clearing or occupying mangrove and inundated forest, and calls for protecting flooded mangrove areas through reforestation or natural regeneration. Conversion and informal land claims in the mangrove domain face statutory gates."
  },
  {
    title: "Community fisheries — no outside contracts (Art. 12)",
    body:
      "In a Community Fishery (CFi) area, the Sub-Decree (local PDF Art. 12) bars agreements with outside persons or entities in the fishing area — even for research. Structure any pathway with MAFF/FiA written authorization; do not treat a CFi committee-only contract as enough."
  },
  {
    title: "EIA for flooded and coastal forest",
    body:
      "Sub-Decree 72 lists flooded and coastal forests at all sizes for IEIA/EIA screening. Prakas 3591 (2025) sets active review clocks (secondary: about 30 / 60 / 90 working days). Do not auto-exempt planting or earthworks from that check."
  },
  {
    title: "Protected-area zoning (ENR / former PA Law)",
    body:
      "MoE protected areas use zone classes (core, conservation, sustainable use, community). Core / conservation zones are the hard legal constraint for planting claims. This pack has no official MoE core-zone map yet — so Legal stop stays not assessed. A WDPA or Ramsar outline is CAUTION context only, not a clearance."
  },
  {
    title: "Carbon, NDC 3.0, and Article 6",
    body:
      "Blue carbon is not a standalone mitigation line in NDC 3.0 (mangroves appear in coastal adaptation measures). Carbon title is largely uncodified; MoE’s Article 6 Operations Manual (2024) sets a positive-list / authorization path and a sovereign claim on mitigation outcomes. Decide voluntary market vs Article 6.2 early; overlapping Verra outlines on the map are double-count context, not permission."
  },
  {
    title: "Screening blockers still open",
    body:
      "No authoritative post-2023 four-zone / core GIS; no validated national CFi boundary layer; abandoned pond tenure can be unclear; EIA annex detail for restoration vs earthworks is partly Khmer-only. Tenure and rights therefore stay CAUTION — never unlock STOP (legal) from these notes alone."
  }
];

/** Compact bullets for printable / Markdown shortlist reports. */
export const LAW_REPORT_BULLETS: string[] = [
  "FiA (MAFF) leads mangroves outside MoE protected areas; MoE leads inside PAs / Ramsar / coastal NPAs.",
  "Fisheries Law 2025: clear/occupy mangrove banned; reforestation / natural regeneration supported (desk Arts. 25–26).",
  "CFi Sub-Decree Art. 12: no external agreements in the CFi area — need MAFF/FiA in the structure.",
  "EIA: flooded & coastal forest — all sizes (Sub-Decree 72); Prakas 3591 clocks secondary.",
  "ENR/PA zoning: core zones matter; this pack has no MoE core GIS → Legal stop not assessed.",
  "NDC 3.0: no standalone blue-carbon mitigation line; Art. 6 Manual / Verra overlap are context flags only.",
  "Flags remain context, not approvals — match the screening offer memo."
];
