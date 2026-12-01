> **Intermediate output**: not the final product. PARTIAL: KD1 entries 008, 009, 011, 012 run; 010 probed.

# Search results: T3 KD gaps (partial, 1 Dec 2026)

Plan: [search-plan-2026-12-01-t3-kd-gaps.md](search-plan-2026-12-01-t3-kd-gaps.md)

**Limitation:** the search tool returns AI summaries with opaque redirect links, so no result below has a verified URL, date or licence. Treat every row as a lead to confirm against the primary document, not as evidence.

| Entry | Gap | Result | Status |
|---|---|---|---|
| 008 NRS revision | gap_003 | Summary says NRS covers 2017-2026 and MoE/UN-REDD/UNDP are drafting an updated strategy and Action and Investment Plan, aligned to the Pentagonal Strategy, Circular Strategy 2023-2028 and a national nesting system. No public draft or date found. | Partial, unverified |
| 009 FRL/NFI support | gap_004 | Summary mentions a UN-REDD/UNDP Nested REDD+ Framework pilot and general JICA/FCPF MRV support. No dated third FRL or funded NFI found. | Not addressed |
| 010 UNFCCC REDD+ page | gap_004 | redd.unfccc.int returned 212 bytes (JS-rendered). cambodia-redd.org loads and has a "FRL officially accepted by the UNFCCC" page. | Needs manual check |
| 011 Art. 6 Ops Manual | gap_005 | Only the existing manual and positive list (tied to conditional NDC activities) described. No revision found. | Not addressed |
| 012 IRTERR report | gap_005 | Search confirmed the document symbol exists, but not its contents. unfccc.int document search returned a 957-byte shell. | Needs manual download |

## Manual steps for the user
1. FCCC/A6/IRTERR.1/2025/KHM: open https://unfccc.int/documents, search the symbol, save the PDF to `inputs/`.
2. REDD+ submissions: open https://redd.unfccc.int, select Cambodia, and confirm no submission after the 2021 FREL.

## Access log

| Date | URL | Error | Archive tried | Outcome |
|---|---|---|---|---|
| 2026-12-01 | https://redd.unfccc.int/submissions.html?country=khm | JS shell, 212 bytes | no | manual check |
| 2026-12-01 | https://unfccc.int/documents?search2=IRTERR.1/2025/KHM | JS shell, 957 bytes | no | manual download |

## Not yet run
Entries 001-004, 006, 007 (KD3 legal), 013-018 (KD2), 019-024 (KD3 finance).

## Source URLs per entry (checked 1 Dec 2026 by HTTP request)

"200" = loads for a script. "403" = blocks scripts, open in a browser. "Not checked" = from the plan's target list, URL not tested. Pages that load are landing or search pages, not the document itself.

| Entry | URL | Check |
|---|---|---|
| 001-004 laws and regulations | https://www.fao.org/faolex/en/ (search "Cambodia fisheries") | 403 |
| 001-004, 023 | https://opendevelopmentcambodia.net/ (laws-record path 404; search the site) | not checked |
| 006, 007 Landesa | https://www.landesa.org/resources/ | 403 |
| 008, 009 NRS and FRL | https://cambodia-redd.org/policies-and-strategies/frl.html | 200 |
| 009 | https://www.forestcarbonpartnership.org/country/cambodia | 403 |
| 009 | https://www.un-redd.org/ | 403 |
| 010 | https://redd.unfccc.int/submissions.html?country=khm | 200 (JS shell, check in browser) |
| 011, 012 | https://unfccc.int/documents (search `FCCC/A6/IRTERR.1/2025/KHM`) | 200 (JS shell) |
| 013 VCS 5584 | https://registry.verra.org/app/projectDetail/VCS/5584 | 200 |
| 014 VCS 5071 | https://registry.verra.org/app/projectDetail/VCS/5071 | 200 |
| 017 seagrass layers | https://habitats.oceanplus.org/ (UNEP-WCMC; the data.unep-wcmc.org dataset 7 link redirects here) | 200 |
| 017 | https://allencoralatlas.org/ | 200 |
| 020 BIOFIN | https://www.biofin.org/cambodia | 403 |
| 021 World Bank | https://documents.worldbank.org/en/publication/documents-reports/documentlist?qterm=Building+a+Blue+Economy+Roadmap+for+Cambodia | 200 |
| 015, 016, 018, 019, 022, 024 | no URL verified | search plan targets only |

## Gap status after document intake (1 Dec 2026, evening)

| Gap | Status | Where |
|---|---|---|
| gap_001 Law on Fisheries 2025, English | Closed with caveat: unofficial translation, Arts 10, 13, 16, 66-69 checked. Art 69 bars CFi from agreements over its area | `inputs/desk-checks/law-on-fisheries-2025-unofficial-en.pdf` |
| gap_002 Landesa 2024 | **Closed (read in full):** Koh Kresna Lok CFi (593 ha; 89 ha mangrove, 92 ha seagrass; 3,339 tCO2e/yr) & PKS-MFMA (10,923 ha, 7 CFis; 2,876 ha mangrove, 2 ha seagrass; 43,167 tCO2e/yr) = 46,506 tCO2e/yr across 8 of 41 coastal CFis | `inputs/cfi/Blue-Carbon-Assessment-Cambodia-Report-Case-Study.pdf`, `inputs/cfi/INDEX.md` |
| gap_003, gap_004 NRS revision, FRL, NFI | Partial: no public NRS draft or post-2021 FRL found. Modified 2nd FRL (May 2021, 60.26 MtCO2e/yr) s.8 & TAR2021 confirm NFI not yet run and next FRL prioritises degradation, enhancement & litter/deadwood/SOC data; FCPF final report (Dec 2022) confirms MoE accepted Nesting Prakas & Guideline pending NCSD GHG sub-decree | `inputs/redd-unfccc/`, `inputs/fcpf/` |
| gap_005 Article 6 Operations Manual revision | Partial: no revised manual found. `FCCC/A6/IRTERR.1/2025/KHM` (Dec 2025 review of Apr 2025 initial report) read: flags significant inconsistencies on cooperative-approach reporting (e.g. copy of authorisation 18.G.1), none on general ITMO authorisation setup; no positive-list detail in main report | `inputs/redd-unfccc/irterr1_2025_KHM.pdf` |
| gap_006 CFi implementing regulations | Not web-searched; Landesa Insight Brief (late 2026) documents ongoing Jul–Sep 2026 state land registration consultations across 24 coastal CFis under GDF | `inputs/cfi/Insight-Brief-CFi-and-Mangrove-Management-in-Cambodia.pdf` |
| gap_007 Seed Fund Country Package | Not searched | |
| gap_008 VCS 5584 and 5071 | Project descriptions held and indexed | `inputs/vcs/` |
| gap_009 Fauna & Flora and IBCI feasibility study | Not found; unpublished. Record as gap | |
| gap_010 BIOFIN | Roadmap planned only; reviews held and indexed | `inputs/biofin/` |
| gap_011 World Bank roadmap | Closed; licence not verified in front matter | `inputs/wb/wb-2023-blue-economy-roadmap-cambodia.pdf` |
| gap_012 ENR Code 2023 Arts 57-63 & 348-387 | **Closed (read in full):** Art 63 requires MoE–MEF inter-ministerial *prakas* for PES payment rates; Art 371(4) sets CPA agreements with subnational administration for up to **25 years** (replaces 15 yrs in PA Law 2008); Art 374 sets 3-yr plan review; Art 384(i) bars destructive fishing in mangroves, coral & seagrass | `inputs/desk-checks/enr-code-2023-moe.pdf` |
| gap_013 Seagrass extent & baseline | Partial from on-disk read: Koh Kresna Lok ~92 ha & PKS-MFMA 2 ha seagrass, plus reference to FiA *Plan for the Sustainable Management of Seagrass Area (2024–2028)* in Landesa 2024; national extent not yet web-searched | `inputs/cfi/Blue-Carbon-Assessment-Cambodia-Report-Case-Study.pdf` |
| gap_014 CFi PES precedents, coastal CFi list & effectiveness | Substantially addressed on disk (all 4 `inputs/cfi/` PDFs read): **41 coastal CFis** total (Landesa 2024); 9 named 2010-registered mangrove CFis show **0.30%/yr vs 0.44%/yr** loss (excl. 1 inactive/reclassified outlier; Landesa 2026 Insight Brief); 24 coastal CFis in state land registration (Jul–Sep 2026); 5-CFi vulnerability & MTPR reports detail SMART patrols, Commune Investment Fund links, PKS-MFMA TWG reactivation, and small-grant/technical gaps | `inputs/cfi/INDEX.md` |
