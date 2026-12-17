# Ocean Accounts snapshot notes — draft-v0

**Status:** Draft / UNVERIFIED. Not an official statistic. `public_ready` is **false**. Scripts must not flip that flag. Separate accounts clearance is required before any claim that these tables are cleared for public SEEA use.

**Product split:** This snapshot is not the restoration screen. GO/CAUTION patches are not SEEA assets. Screen `area_ha` stays planar on EPSG:32648. SEEA hectares here are equal-area on EPSG:6933.

## Scope lock

| Item | Lock |
| --- | --- |
| EAA | Cambodia coastal four (Koh Kong, Preah Sihanouk, Kampot, Kep) (`KHM-L20-coastal-four`). Not national Cambodia. Not the EEZ. |
| Ecosystem | IUCN GET v2.1 `MFT1.2` mangroves only |
| Product | GMW v4.1.12 annual extent (Zenodo 10.5281/zenodo.21346457, CC BY 4.0) |
| Years | Annual series 1985–2025. SEEA opening 1996; closing 2025. Extra extent year 2015 |
| Area CRS | EPSG:6933 (WGS 84 / NSIDC EASE-Grid 2.0) |
| Change | Net only (`change_basis=net_only`). Additions and reductions stay `..` |
| SDF | Off the public request path. Not used in this compile |
| Condition / services / NPV | `..` until measured |

1996 sits in the GMW pre-2000 window where Landsat coverage is sparse and the producers infilled from nearest years. Treat the opening stock as less reliable than 2025.

## Measure

Opening 45239.2507 ha; closing 34896.7223 ha; net -10342.5284 ha.

2015 extent 39106.3472 ha (Koh Kong 31522.1230; Preah Sihanouk 6172.8223; Kampot 907.5732; Kep 503.8287). 2015 is in the locked GMW v4.1.12 annual extent and was measured with the same L20 clip and EPSG:6933 method as the other account years.

Method: for each year 1985–2025, read GMW v4.1.12 Cambodia (`KHM`) polygons; clip to L20 coastal-four; reproject to EPSG:6933; sum polygon area in hectares. Opening 1996 and closing 2025 were cross-checked against the Zenodo country GeoPackages. Areas are **uncorrected** map area. GMW published country statistics apply a 0.9775 accuracy correction and are national, so they are not used here. Consecutive-year stock differences are net change only.

Province rows are a split of the same EAA clip, using L20 `shapeISO` / `shapeID`. Tables only; no choropleth.

L20 source licence is ODbL 1.0 (OpenStreetMap / Wambacher). Attribute geoBoundaries and OpenStreetMap. The screen already uses these boundaries.

## What this is not

- Not GO/CAUTION restoration patches, Locate stubs, WDPA, or VERRA.
- Not GMW v3 or SDF GMW v4.0.19.
- Not KD2 Table A2.
- Not Accounting bot runtime, RAG, or knowledge-base text.
- FLAG / INTERNAL / L15 stay offline.

## Citation

- Bunting, P. et al. (2026). Global Mangrove Watch: Timeseries of Mangrove Extent (Version 4.1.12) [Dataset]. Zenodo. https://doi.org/10.5281/zenodo.21346457
- geoBoundaries gbOpen KHM ADM1 (Runfola et al. 2020); source OpenStreetMap / Wambacher; boundary licence ODbL 1.0; coastal four already staged as L20.

## Gaps

Every unmeasured SEEA row is `..`, never `0`. See `gaps.csv`.
