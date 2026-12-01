> **Intermediate output**: not the final product.

# Search Plan: T3 key deliverables KD1 to KD3, evidence gaps

**Generated:** 2026-12-01
**Source documents:** [prd-kd1-nrs-frel-blue-carbon.md](../prd-kd1-nrs-frel-blue-carbon.md), [prd-kd2-blue-carbon-project-idea-note.md](../prd-kd2-blue-carbon-project-idea-note.md), [prd-kd3-seed-fund-blue-carbon-cfi.md](../prd-kd3-seed-fund-blue-carbon-cfi.md), plus the gaps tables in `outputs/01`, `outputs/02` and `intermediate/research-scoping-frameworks.md`
**Gaps identified:** 14
**Search entries:** 24 (23 to run; entry 005 closed by repo-check)
**Director verdict:** APPROVED, advisory issues noted
**Beads:** `khm-ais`

**Source focus (user's standing order, global CLAUDE.md):** national government law and data first; then peer-reviewed papers; then grey literature from agencies and multilaterals; then global products for gaps or cross-checks. No news as evidence: where a news item surfaces, follow it to the decree, dataset or report it cites. AI deep-research output is a reading list only.

**Fetching rules for whoever executes:** on a 403, 404, timeout or paywall, try once, plus one archive copy (web.archive.org) for a dead government host, then stop and log it in section "Access log" at the end of this file. Give the user a clickable URL and exact save steps for anything that needs a manual download. Never send the user's email to any API; use `research-lookup@example.org` where one asks. Record the licence and the URL stating it for every document kept. Save documents into `inputs/desk-checks/` (law and policy) or `inputs/` (reports), never into `outputs/`.

**Check the repo first.** Before running an entry, grep `inputs/`, `intermediate/` and `/Users/z5238824/Documents/GitHub/CI Engagement` for the title. Entries marked "repo-check" have a partial lead already on disk.

---

## Data gaps

| Gap ID | Description | Type | Needed by | Source location |
|---|---|---|---|---|
| gap_001 | English text (official or reliable translation) of the 2025 Law on Fisheries, NS/RKM/0625/028, for Arts 10, 13, 16 and 66-69 | evidence | KD3 legal; KD2 partners | PRD KD3 s6 correction; research-scoping-frameworks row "Fisheries Law 2025" |
| gap_002 | Landesa (2024) Blue Carbon Assessment, Cambodia case study: CFi tenure and carbon at two sites | evidence | KD3 legal and candidates | Jamil ToR references; research-scoping-frameworks tenure row (title only) |
| gap_003 | Status of the National REDD+ Strategy revision after the 2017-2026 strategy, and any public draft | context | KD1 | PRD KD1 s9; Note 2 gaps table (NRS revision status, U) |
| gap_004 | Any FREL update, third FRL plan, or National Forest Inventory plan after the 2021 submission | evidence | KD1 | Note 2 s7 (next FRL undated, NFI unfunded) |
| gap_005 | 2025 revision of the Article 6 Operations Manual (positive list, fees) | evidence | KD1 one line; KD2 pathway | Note 2 s7; Note 3 L1 |
| gap_006 | Implementing regulations (sub-decree, Prakas) for CFi under the 2025 law, especially management plans and benefit-sharing | evidence | KD3 | PRD KD3 s6 |
| gap_007 | Public Seed Fund material on Cambodia's Country Package design (concept note, design-phase page, coordinator ToR) | context | KD3 | Note 1 gaps (no Cambodia template; DCC listing 403) |
| gap_008 | Current status and documents for VCS 5584 Krasop Blue Carbon and VCS 5071 mangrove ARR, especially CFi roles and benefit-sharing | evidence | KD2 overlap; KD3 candidates | KD2 PRD overlap warning; vcs-5071-5584-PROVENANCE.txt |
| gap_009 | Outputs of the Fauna & Flora and IBCI Cambodia mangrove and seagrass feasibility study | data | KD2; KD3 | Note 1 s6 (outputs not seen) |
| gap_010 | UNDP BIOFIN Cambodia blue carbon roadmap and the "Blue Carbon Finance Solution" | context | KD3 finance; KD2 rationale | Jamil ToR references; Note 1 s6 |
| gap_011 | World Bank (2023) *Building a Blue Economy Roadmap for Cambodia* | context | KD3 | Jamil ToR references |
| gap_012 | English text of the 2023 Environment and Natural Resources Code, Arts 57-63 (ecosystem services, PES) and 348-387 (protected areas, CPAs) | evidence | KD3 legal; KD1 benefit-sharing | research-scoping-frameworks row "ENR Code 2023" (English not retrieved). **Closed by repo-check, 1 Dec 2026:** `inputs/desk-checks/enr-code-2023-moe.pdf` is the MoE English text ("Code on Environment and Natural Resources"). Read Arts 57-63 and 348-387 from it; ClientEarth's 2024 analysis is also held. Entry 005 not needed |
| gap_013 | Cambodia seagrass extent and inventory data (national or provincial, with date and method) | data | KD1 Track B; KD3 seagrass candidate | Note 2 gaps (no seagrass inventory); Note 1 adaptation measure 8 baseline mismatch |
| gap_014 | Precedents for CFi stewardship payments or PES in Cambodia (rates, funders, programmes), and a list of coastal CFi | data | KD3 incentive options and candidates | research-scoping-frameworks PES row (pilot rates only); CFi boundary layer gap |

---

## Search entries

### KD3 legal basis

### entry_001: 2025 Law on Fisheries, English text
**Query:** `"Law on Fisheries" Cambodia 2025 English translation "NS/RKM/0625/028"`
**Source type:** government
**Target sources:** FAOLEX (faolex.fao.org), Open Development Cambodia laws records, MAFF and GDF websites, ECOLEX
**Rationale:** FAOLEX and ODC carry English texts or summaries of Cambodian laws, keyed to the Royal Kram number.
**Confidence:** medium. The Khmer scan is known to exist; an English version may not yet be published.

### entry_002: 2025 Law on Fisheries, secondary analysis of CFi articles
**Query:** `Cambodia 2025 fisheries law "community fisheries" legal entity analysis mangrove "fisheries management area"`
**Source type:** grey_literature
**Target sources:** FAO, WorldFish, ClientEarth, Open Development Mekong, IUCN Asia
**Rationale:** If no English law text exists, a reputable legal analysis quoting the articles is the next-best citation after the CI report.
**Confidence:** medium. The law is recent, so analyses may be few.

### entry_003: CFi implementing regulations
**Query:** `Cambodia sub-decree OR prakas "community fisheries" management 2025 OR 2026 benefit sharing`
**Source type:** government
**Target sources:** FAOLEX, Open Development Cambodia, GDF (fia.maff.gov.kh), MAFF legal documents
**Rationale:** CFi operation and revenue rules sit in subordinate instruments, which FAOLEX and ODC index.
**Confidence:** low. Regulations under the 2025 law may not be issued yet; the 2007 sub-decree on CFi management may still apply and should be recorded if found.

### entry_004: 2007 CFi sub-decree and Prakas, as the fallback rulebook
**Query:** `"Sub-Decree on Community Fisheries Management" Cambodia English faolex`
**Source type:** government
**Target sources:** FAOLEX, Open Development Cambodia
**Rationale:** Until new regulations issue, the earlier CFi instruments govern CFi committees, by-laws and agreements.
**Confidence:** high. This instrument is widely indexed in English.

### entry_005: ENR Code 2023, English text (after repo-check)
**Query:** `"Code of Environment and Natural Resources" Cambodia 2023 English pdf`
**Source type:** government
**Target sources:** MoE (moe.gov.kh), climate-laws.org, FAOLEX, Open Development Cambodia
**Rationale:** Arts 57-63 and 348-387 need the primary text before article numbers are cited.
**Confidence:** medium. An English text is reported to exist, but no direct PDF link was found on 20 Nov 2026.

### entry_006: Landesa 2024 report
**Query:** `Landesa 2024 "blue carbon" Cambodia "community fisheries" tenure assessment`
**Source type:** grey_literature
**Target sources:** landesa.org publications, ReliefWeb, Open Development Cambodia library
**Rationale:** It is the closest existing study to KD3 and is named in Jamil's ToR.
**Confidence:** medium. The title is known, but the report may be gated or unpublished.

### entry_007: Landesa report, alternative title search
**Query:** `Landesa "Blue Carbon Assessment" "Cambodia Case Study"`
**Source type:** grey_literature
**Target sources:** landesa.org, Google Scholar, ResearchGate
**Rationale:** Exact-title search catches a PDF filed under a programme page.
**Confidence:** medium. Exact phrase from Jamil's ToR.

### KD1 REDD+ architecture

### entry_008: National REDD+ Strategy revision
**Query:** `Cambodia "National REDD+ Strategy" 2027 OR revision OR "2026-2030" OR update Ministry of Environment`
**Source type:** government
**Target sources:** Cambodia REDD+ website (cambodia-redd.org), MoE DCC, UN-REDD, FCPF
**Rationale:** The revision timeline and any draft set what KD1 aligns with.
**Confidence:** medium. Revision is expected; a public draft is uncertain.

### entry_009: FCPF or UN-REDD support for the NRS revision and the next FRL
**Query:** `Cambodia REDD+ readiness 2025 OR 2026 "forest reference level" OR "national forest inventory" FCPF OR UN-REDD OR JICA`
**Source type:** grey_literature
**Target sources:** FCPF country page, UN-REDD Cambodia, JICA project pages, FAO
**Rationale:** Funded support for an NFI or third FRL would date the "next FRL" milestone.
**Confidence:** medium. Programme pages exist; currency varies.

### entry_010: UNFCCC REDD+ submissions after 22 Nov 2026
**Query:** `site:redd.unfccc.int Cambodia submission`
**Source type:** government
**Target sources:** redd.unfccc.int country page for KHM
**Rationale:** This repeats the 22 Nov 2026 check to confirm no new FRL or technical annex.
**Confidence:** high. Authoritative registry, already known to resolve.

### entry_011: Article 6 Operations Manual revision
**Query:** `Cambodia "Article 6" "Operations Manual" revised OR 2025 OR 2026 Ministry of Environment carbon crediting`
**Source type:** government
**Target sources:** MoE carbon crediting pages, UNFCCC Article 6 CARP, Cambodia Carbon Crediting Secretariat
**Rationale:** The positive list gates mangrove and seagrass authorisation in KD1 and KD2.
**Confidence:** medium. The revision was scheduled for 2025; none was found by 22 Nov 2026.

### entry_012: Article 6.2 technical expert review of Cambodia's initial report
**Query:** `"FCCC/A6/IRTERR.1/2025/KHM"`
**Source type:** government
**Target sources:** unfccc.int documents
**Rationale:** The review flagged "significant inconsistencies" and was not read; it may comment on the positive list.
**Confidence:** high. Exact document symbol.

### KD2 and KD3 projects and sites

### entry_013: VCS 5584 Krasop Blue Carbon documents
**Query:** `"Krasop Blue Carbon" VCS 5584 project description OR PDD Climate+`
**Source type:** practitioner
**Target sources:** Verra registry project 5584, Climate+ website
**Rationale:** Its boundary overlaps the Peam Krasaop GO window, and its CFi and benefit-sharing terms are a precedent.
**Confidence:** high. A registry page exists; documents may be under validation.

### entry_014: VCS 5071 mangrove ARR documents
**Query:** `Verra VCS 5071 "mangrove afforestation and reforestation" Cambodia Kampot Kep "Koh Kong" community`
**Source type:** practitioner
**Target sources:** Verra registry project 5071, proponent sites (ATR, Trend Tech), GDF
**Rationale:** This confirms project status, the missing Koh Kong boundary and CFi involvement.
**Confidence:** medium. Registry documents are available; the Koh Kong extent is unpublished as at 23 Nov 2026.

### entry_015: Fauna & Flora and IBCI feasibility study
**Query:** `"Fauna & Flora" OR "International Blue Carbon Institute" Cambodia mangrove seagrass "feasibility study" blue carbon`
**Source type:** grey_literature
**Target sources:** fauna-flora.org, bluecarboninstitute.org.sg, CI news pages
**Rationale:** Site carbon data would anchor KD2 site choice and KD3 candidates.
**Confidence:** low. The study started in early 2026 and outputs may be unpublished. Record as a gap if not found; do not request.

### entry_016: Seagrass extent, peer-reviewed
**Query:** `Cambodia seagrass extent mapping Kampot Kep "Koh Kong" Sentinel-2 OR survey`
**Source type:** academic
**Target sources:** Google Scholar, Remote Sensing (MDPI), Frontiers in Marine Science, Botanica Marina
**Rationale:** KD1 Track B and the KD3 seagrass candidate need a dated extent figure with method.
**Confidence:** medium. Provincial studies exist (Kampot); national coverage is weak.

### entry_017: Seagrass extent, global product cross-check
**Query:** `"Allen Coral Atlas" OR "UNEP-WCMC global seagrass" Cambodia seagrass distribution dataset`
**Source type:** dataset
**Target sources:** UNEP-WCMC Ocean Data Viewer, Allen Coral Atlas
**Rationale:** Global layers act as a cross-check only, and the licence must be recorded.
**Confidence:** medium. Products exist; Cambodian accuracy is unknown.

### entry_018: Seagrass, national inventory or NDC baseline source
**Query:** `Cambodia seagrass baseline hectares Ministry of Environment OR Fisheries "seagrass" inventory NDC adaptation`
**Source type:** government
**Target sources:** MoE, GDF, Cambodia BTR1, NBSAP 2026-2030
**Rationale:** This should resolve the NDC 3.0 adaptation measure 8 baseline mismatch noted in Note 1.
**Confidence:** low. No inventory is known to exist.

### KD3 finance and programme context

### entry_019: Seed Fund Cambodia Country Package
**Query:** `"Seed Fund for Country Packages" Cambodia "Country Package" design 2026`
**Source type:** grey_literature
**Target sources:** seedfundfornature.org, FCLP (forestclimateleaders.org), CI
**Rationale:** Any public design note would shape how KD3 sections slot in.
**Confidence:** medium. The Cambodia page exists but says "Design phase"; detail may be internal.

### entry_020: UNDP BIOFIN Cambodia blue carbon
**Query:** `BIOFIN Cambodia "blue carbon" roadmap OR "finance solution" 2026`
**Source type:** grey_literature
**Target sources:** biofin.org Cambodia, UNDP Cambodia
**Rationale:** BIOFIN is drafting the national roadmap with MoE; KD3 must complement it, not duplicate it.
**Confidence:** medium. The BIOFIN country page exists; the roadmap may be in progress.

### entry_021: World Bank 2023 Blue Economy Roadmap
**Query:** `"Building a Blue Economy Roadmap for Cambodia" World Bank 2023`
**Source type:** grey_literature
**Target sources:** documents.worldbank.org, openknowledge.worldbank.org
**Rationale:** It is named in Jamil's ToR; Open Knowledge usually states CC BY 3.0 IGO.
**Confidence:** high. Exact title from a reference list, and a World Bank repository.

### entry_022: CFi PES and stewardship payment precedents
**Query:** `Cambodia "community fisheries" OR "community protected area" "payment for ecosystem services" OR "conservation agreement" mangrove payment per household`
**Source type:** grey_literature
**Target sources:** CI Cambodia, WCS Cambodia, Wildlife Alliance, IUCN Mangroves for the Future, WorldFish
**Rationale:** Rates and delivery models beyond bird-nest and patrol payments ground KD3 near-term options.
**Confidence:** medium. Conservation agreements in Cambodia (e.g., CI, WCS) are documented, mostly terrestrial.

### entry_023: Coastal CFi list
**Query:** `list of community fisheries Cambodia coastal provinces Koh Kong Kampot Kep "Preah Sihanouk" number CFi`
**Source type:** dataset
**Target sources:** Open Development Cambodia datasets, GDF statistics, FAO
**Rationale:** Candidate projects need CFi names or counts by province.
**Confidence:** medium. ODC holds CFi datasets of varying date; coastal boundaries are not open data.

### entry_024: Peer-reviewed evidence on CFi effectiveness for mangroves
**Query:** `community fisheries Cambodia mangrove management effectiveness tenure study`
**Source type:** academic
**Target sources:** Google Scholar, Ocean & Coastal Management, Marine Policy, Forests
**Rationale:** This supports KD3's claim that CFi are a credible delivery vehicle, beyond the CI report.
**Confidence:** medium. A small literature exists (e.g., Peam Krasaop, Koh Kong).

---

## Director assessment

### Gap coverage
**Verdict:** Strong
All 14 gaps have at least one entry. Gaps 001, 002, 013 and 014 get two or three entries because their primary source may not exist. Gap 012 is gated on a repo check, since a file already exists.

### Query precision
**Verdict:** Acceptable
Exact titles and symbols are quoted (entries 007, 012, 021). Entries 003 and 018 are broad by necessity, since the instruments may not exist.

### Source diversity
**Verdict:** Strong
Government sources lead for law and REDD+. Peer-reviewed sources cover seagrass and CFi effectiveness. Global products appear only as a cross-check (017). No news entries.

### Confidence tier calibration
**Verdict:** Acceptable
Entry 015 is held at low because the outputs are likely unpublished. Entry 004 is high because the 2007 instrument is well indexed.

### Actionability
**Verdict:** Strong
Every query runs as written. Entry 010 uses a site: operator that WebSearch supports.

### Relevance alignment
**Verdict:** Strong
Each entry maps to one gap and one KD use.

**Overall verdict:** APPROVED, advisory issues noted. The plan is tight (24 entries for 14 gaps). The main risk is that four gaps (003, 006, 009, 013) have no public source; record those as gaps with a desk stand-in rather than chasing them.

Advisory issues:
1. Entry 003: if nothing returns, rely on entry 004 and state that 2025 regulations were not found.
2. Entry 015: do not escalate to an outside request. Record the gap and use the CI report p. 12 description.
3. Entry 005: not needed; the repo already holds the English MoE text.

---

## Suggested execution order

Run in priority order of PRD deadlines:
1. **KD1** (outline 4 Dec): entries 008, 009, 010, 011, 012.
2. **KD3** (outline 7 Dec): entries 001-007, 019-024.
3. **KD2** (outline 10 Dec): entries 013-018.

Use the mid-tier model for fetching and checks.

## Execution instructions

Run each query with WebSearch in standard mode, or extended mode for 006, 008, 011 and 015. For each result:
1. Record whether the gap was addressed (fully / partially / not addressed).
2. Note the source title, URL, date, and licence with the URL that states it.
3. Flag any query that returns nothing relevant, for a single reformulation.

Write results to `intermediate/search-results-2026-12-01-t3-kd-gaps.md` and update the PRD that needs them.

## Access log

| Date | URL | Error | Archive tried | Outcome |
|---|---|---|---|---|
