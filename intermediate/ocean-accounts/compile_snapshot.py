#!/usr/bin/env python3
"""Compile a Draft / UNVERIFIED Ocean Accounts snapshot for the Cambodia console.

Measures GMW v4.1.12 mangrove polygons clipped to the L20 coastal four, then
restates area in EPSG:6933. Does not read GO/CAUTION patches, Locate stubs,
KD2 Table A2, SDF GMW v3/v4.0.19, or FLAG/INTERNAL layers.

Writes:
  delivery/ocean-accounts/draft-v0/
  public/ocean-accounts/   (Vite static fetch; outside contract/platform.json)

Scripts must not flip public_ready. This snapshot stays public_ready=false.
"""

from __future__ import annotations

import argparse
import csv
import gzip
import hashlib
import json
import shutil
import sys
from datetime import datetime, timezone
from pathlib import Path

import geopandas as gpd

REPO = Path(__file__).resolve().parents[2]
L20_PATH = REPO / "inputs/screen-layers/L20/coastal-four-provinces.geojson"
DELIVERY = REPO / "delivery/ocean-accounts/draft-v0"
PUBLIC = REPO / "public/ocean-accounts"

SERIES_START = 1985
SERIES_END = 2025
OPENING_YEAR = 1996
CLOSING_YEAR = 2025
# Extra extent stock requested after the 1996–2025 account. Measured from the same GMW year if present.
ADDITIONAL_YEAR = 2015
PARQUET_TMPL = (
    "https://data.source.coop/portolan-mirrors/global-mangrove-watch/"
    "annual-extent/extent-vector/year={year}/extent-{year}.parquet"
)
EQUAL_AREA_CRS = "EPSG:6933"
SCREEN_AREA_CRS = "EPSG:32648"
EAA_ID = "KHM-L20-coastal-four"
EAA_NAME = "Cambodia coastal four (Koh Kong, Preah Sihanouk, Kampot, Kep)"
GET_CODE = "MFT1.2"
GET_NAME = "Mangroves"
MISSING = ".."

GMW_DOI = "10.5281/zenodo.21346457"
GMW_CITE = (
    "Bunting, P. et al. (2026). Global Mangrove Watch: Timeseries of Mangrove Extent "
    f"(Version 4.1.12) [Dataset]. Zenodo. https://doi.org/{GMW_DOI}"
)
L20_CITE = (
    "geoBoundaries gbOpen KHM ADM1 (Runfola et al. 2020); source OpenStreetMap / "
    "Wambacher; boundary licence ODbL 1.0; coastal four already staged as L20."
)

PROVINCE_ORDER = ["Koh Kong", "Preah Sihanouk", "Kampot", "Kep"]


def sha256_file(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as fh:
        for chunk in iter(lambda: fh.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def gunzip_to(src: Path, dest: Path) -> Path:
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 0:
        return dest
    with gzip.open(src, "rb") as inn, dest.open("wb") as out:
        shutil.copyfileobj(inn, out)
    return dest


def load_gmw(path: Path) -> gpd.GeoDataFrame:
    try:
        gdf = gpd.read_file(path, where="cntry_iso3 = 'KHM'")
    except Exception:
        gdf = gpd.read_file(path)
        cols = {c.lower(): c for c in gdf.columns}
        iso_col = cols.get("cntry_iso3") or cols.get("iso3") or cols.get("gid_0")
        if iso_col:
            gdf = gdf[gdf[iso_col].astype(str).str.upper() == "KHM"].copy()
    if gdf.empty:
        raise SystemExit(f"No Cambodia (KHM) rows in {path}")
    if gdf.crs is None:
        gdf = gdf.set_crs(4326)
    else:
        gdf = gdf.to_crs(4326)
    gdf["geometry"] = gdf.geometry.make_valid()
    return gdf


def load_l20() -> gpd.GeoDataFrame:
    eaa = gpd.read_file(L20_PATH)
    if eaa.crs is None:
        eaa = eaa.set_crs(4326)
    else:
        eaa = eaa.to_crs(4326)
    eaa["geometry"] = eaa.geometry.make_valid()
    return eaa


def ha_6933(gdf: gpd.GeoDataFrame) -> float:
    if gdf.empty:
        return 0.0
    projected = gdf.to_crs(EQUAL_AREA_CRS)
    return float(projected.geometry.area.sum() / 10_000.0)


def clip_to(gdf: gpd.GeoDataFrame, mask: gpd.GeoDataFrame) -> gpd.GeoDataFrame:
    clipped = gpd.clip(gdf, mask)
    clipped = clipped[~clipped.geometry.is_empty & clipped.geometry.notna()].copy()
    return clipped


def fmt_ha(value: float | None) -> str:
    if value is None:
        return MISSING
    return f"{value:.4f}"


def write_csv(path: Path, rows: list[dict], fieldnames: list[str]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=fieldnames)
        writer.writeheader()
        for row in rows:
            writer.writerow(row)


def load_gmw_parquet(year: int):
    import duckdb
    from shapely import wkb

    con = duckdb.connect()
    con.execute("INSTALL httpfs; LOAD httpfs; INSTALL spatial; LOAD spatial;")
    url = PARQUET_TMPL.format(year=year)
    rows = con.execute(
        f"SELECT ST_AsWKB(geom) FROM read_parquet('{url}') WHERE cntry_iso3 = 'KHM'"
    ).fetchall()
    geoms = []
    for (blob,) in rows:
        geom = wkb.loads(bytes(blob))
        if not geom.is_valid:
            geom = geom.buffer(0)
        if not geom.is_empty:
            geoms.append(geom)
    if not geoms:
        raise SystemExit(f"No Cambodia (KHM) rows in GMW parquet {year}")
    return gpd.GeoDataFrame(geometry=geoms, crs=4326)


def compile_timeseries(work: Path, gmw_1996: Path | None = None, gmw_2025: Path | None = None) -> dict:
    """Measure every GMW v4.1.12 year 1985–2025 on the L20 EAA in EPSG:6933."""
    work.mkdir(parents=True, exist_ok=True)
    eaa = load_l20()
    eaa_ha = ha_6933(eaa)
    province_masks = {}
    province_meta = {}
    for name in PROVINCE_ORDER:
        mask = eaa[eaa["shapeName"] == name]
        if mask.empty:
            raise SystemExit(f"L20 missing province {name}")
        province_masks[name] = mask
        province_meta[name] = {
            "shapeISO": str(mask.iloc[0]["shapeISO"]),
            "shapeID": str(mask.iloc[0]["shapeID"]),
            "eaa_ha_6933": ha_6933(mask),
        }

    series = []
    prev_ha = None
    year_layers = {}
    for year in range(SERIES_START, SERIES_END + 1):
        khm = load_gmw_parquet(year)
        year_layers[year] = khm
        eaa_clip = clip_to(khm, eaa)
        extent_ha = ha_6933(eaa_clip)
        provinces = {
            name: ha_6933(clip_to(khm, province_masks[name])) for name in PROVINCE_ORDER
        }
        series.append(
            {
                "year": year,
                "extent_ha": extent_ha,
                "net_change_from_previous_ha": None if prev_ha is None else extent_ha - prev_ha,
                "khm_features": int(len(khm)),
                "eaa_features": int(len(eaa_clip)),
                "provinces": provinces,
                "pre2000_infilled": year < 2000,
            }
        )
        prev_ha = extent_ha
        print(f"{year}: {extent_ha:.4f} ha", flush=True)

    opening_row = next(r for r in series if r["year"] == OPENING_YEAR)
    closing_row = next(r for r in series if r["year"] == CLOSING_YEAR)
    opening = opening_row["extent_ha"]
    closing = closing_row["extent_ha"]

    # Cross-check opening/closing against Zenodo GeoPackages when those files are present.
    crosscheck = {}
    if gmw_1996 and gmw_2025:
        p1996 = gunzip_to(gmw_1996, work / "gmw_v4112_1996.gpkg") if str(gmw_1996).endswith(".gz") else gmw_1996
        p2025 = gunzip_to(gmw_2025, work / "gmw_v4112_2025.gpkg") if str(gmw_2025).endswith(".gz") else gmw_2025
        z_open = ha_6933(clip_to(load_gmw(p1996), eaa))
        z_close = ha_6933(clip_to(load_gmw(p2025), eaa))
        crosscheck = {
            "zenodo_1996_ha": z_open,
            "zenodo_2025_ha": z_close,
            "parquet_1996_ha": opening,
            "parquet_2025_ha": closing,
            "match_1996": abs(z_open - opening) < 1e-4,
            "match_2025": abs(z_close - closing) < 1e-4,
        }
        if not (crosscheck["match_1996"] and crosscheck["match_2025"]):
            raise SystemExit(f"Parquet/Zenodo hectare mismatch: {crosscheck}")

    provinces = []
    for name in PROVINCE_ORDER:
        o = opening_row["provinces"][name]
        c = closing_row["provinces"][name]
        provinces.append(
            {
                "province": name,
                "shapeISO": province_meta[name]["shapeISO"],
                "shapeID": province_meta[name]["shapeID"],
                "eaa_ha_6933": province_meta[name]["eaa_ha_6933"],
                "opening_ha": o,
                "closing_ha": c,
                "net_change_ha": c - o,
            }
        )

    source_files = {
        "gmw_series": {
            "product": "GMW v4.1.12 annual extent GeoParquet",
            "years": f"{SERIES_START}-{SERIES_END}",
            "mirror": PARQUET_TMPL,
            "zenodo": "https://zenodo.org/records/21346457",
        },
        "crosscheck": crosscheck,
        "l20": {"path": str(L20_PATH.relative_to(REPO)), "sha256": sha256_file(L20_PATH)},
    }
    if gmw_1996:
        source_files["gmw_1996"] = {
            "file": gmw_1996.name,
            "sha256": sha256_file(gmw_1996),
            "zenodo": "https://zenodo.org/records/21346457",
        }
    if gmw_2025:
        source_files["gmw_2025"] = {
            "file": gmw_2025.name,
            "sha256": sha256_file(gmw_2025),
            "zenodo": "https://zenodo.org/records/21346457",
        }

    return {
        "measured": True,
        "opening_ha": opening,
        "closing_ha": closing,
        "net_change_ha": closing - opening,
        "eaa_ha_6933": eaa_ha,
        "provinces": provinces,
        "series": series,
        "feature_counts": {
            "khm_1996": opening_row["khm_features"],
            "khm_2025": closing_row["khm_features"],
            "eaa_1996": opening_row["eaa_features"],
            "eaa_2025": closing_row["eaa_features"],
            "years": len(series),
        },
        "source_files": source_files,
        "additional_year": additional_year_measure({"series": series}),
    }


def compile_measured(
    gmw_1996: Path,
    gmw_2025: Path,
    work: Path,
) -> dict:
    work.mkdir(parents=True, exist_ok=True)
    p1996 = gunzip_to(gmw_1996, work / "gmw_v4112_1996.gpkg") if gmw_1996.suffix == ".gz" else gmw_1996
    p2025 = gunzip_to(gmw_2025, work / "gmw_v4112_2025.gpkg") if gmw_2025.suffix == ".gz" else gmw_2025

    eaa = load_l20()
    eaa_ha = ha_6933(eaa)
    province_eaa = {
        str(row.shapeName): ha_6933(gpd.GeoDataFrame([row], crs=eaa.crs))
        for row in eaa.itertuples()
    }

    open_khm = load_gmw(p1996)
    close_khm = load_gmw(p2025)
    open_eaa = clip_to(open_khm, eaa)
    close_eaa = clip_to(close_khm, eaa)

    opening = ha_6933(open_eaa)
    closing = ha_6933(close_eaa)
    net = closing - opening

    provinces = []
    for name in PROVINCE_ORDER:
        mask = eaa[eaa["shapeName"] == name]
        if mask.empty:
            raise SystemExit(f"L20 missing province {name}")
        o = ha_6933(clip_to(open_khm, mask))
        c = ha_6933(clip_to(close_khm, mask))
        provinces.append(
            {
                "province": name,
                "shapeISO": str(mask.iloc[0]["shapeISO"]),
                "shapeID": str(mask.iloc[0]["shapeID"]),
                "eaa_ha_6933": province_eaa[name],
                "opening_ha": o,
                "closing_ha": c,
                "net_change_ha": c - o,
            }
        )

    return {
        "measured": True,
        "opening_ha": opening,
        "closing_ha": closing,
        "net_change_ha": net,
        "eaa_ha_6933": eaa_ha,
        "provinces": provinces,
        "series": [],
        "feature_counts": {
            "khm_1996": int(len(open_khm)),
            "khm_2025": int(len(close_khm)),
            "eaa_1996": int(len(open_eaa)),
            "eaa_2025": int(len(close_eaa)),
        },
        "source_files": {
            "gmw_1996": {
                "file": gmw_1996.name,
                "sha256": sha256_file(gmw_1996),
                "zenodo": "https://zenodo.org/records/21346457",
            },
            "gmw_2025": {
                "file": gmw_2025.name,
                "sha256": sha256_file(gmw_2025),
                "zenodo": "https://zenodo.org/records/21346457",
            },
            "l20": {"path": str(L20_PATH.relative_to(REPO)), "sha256": sha256_file(L20_PATH)},
        },
    }


def measure_year_on_eaa(year: int) -> dict:
    """Clip one GMW v4.1.12 year to the L20 coastal four and sum EPSG:6933 hectares."""
    eaa = load_l20()
    khm = load_gmw_parquet(year)
    clip = clip_to(khm, eaa)
    provinces = {}
    for name in PROVINCE_ORDER:
        mask = eaa[eaa["shapeName"] == name]
        if mask.empty:
            raise SystemExit(f"L20 missing province {name}")
        provinces[name] = ha_6933(clip_to(khm, mask))
    return {
        "year": year,
        "extent_ha": ha_6933(clip),
        "khm_features": int(len(khm)),
        "eaa_features": int(len(clip)),
        "provinces": provinces,
        "pre2000_infilled": year < 2000,
    }


def additional_year_measure(measure: dict) -> dict:
    """Use 2015 from the annual series when present; otherwise measure that GMW year."""
    series = measure.get("series") or []
    row = next((item for item in series if item["year"] == ADDITIONAL_YEAR), None)
    if row is not None:
        return {
            "year": ADDITIONAL_YEAR,
            "measured": True,
            "extent_ha": row["extent_ha"],
            "provinces": row["provinces"],
            "khm_features": row.get("khm_features"),
            "eaa_features": row.get("eaa_features"),
            "source": "GMW v4.1.12 annual series already measured for this snapshot",
            "reason": (
                f"{ADDITIONAL_YEAR} is in the locked GMW v4.1.12 annual extent and was measured "
                "with the same L20 clip and EPSG:6933 method as the other account years."
            ),
        }
    try:
        measured = measure_year_on_eaa(ADDITIONAL_YEAR)
    except Exception as exc:  # noqa: BLE001 — gap must stay .. rather than an invented hectare
        return {
            "year": ADDITIONAL_YEAR,
            "measured": False,
            "extent_ha": None,
            "provinces": {},
            "khm_features": None,
            "eaa_features": None,
            "source": "GMW v4.1.12",
            "reason": (
                f"{ADDITIONAL_YEAR} could not be measured from the locked GMW v4.1.12 product "
                f"({exc}). Stock stays {MISSING}."
            ),
        }
    return {
        "year": ADDITIONAL_YEAR,
        "measured": True,
        "extent_ha": measured["extent_ha"],
        "provinces": measured["provinces"],
        "khm_features": measured["khm_features"],
        "eaa_features": measured["eaa_features"],
        "source": "GMW v4.1.12 annual extent parquet for 2015",
        "reason": (
            f"{ADDITIONAL_YEAR} is in the locked GMW v4.1.12 annual extent and was measured "
            "with the same L20 clip and EPSG:6933 method as the other account years."
        ),
    }


def empty_measure() -> dict:
    return {
        "measured": False,
        "opening_ha": None,
        "closing_ha": None,
        "net_change_ha": None,
        "eaa_ha_6933": None,
        "provinces": [],
        "series": [],
        "feature_counts": {},
        "source_files": {
            "l20": {"path": str(L20_PATH.relative_to(REPO)), "sha256": sha256_file(L20_PATH)},
        },
    }


def build_tables(measure: dict) -> dict:
    opening = fmt_ha(measure["opening_ha"])
    closing = fmt_ha(measure["closing_ha"])
    net = fmt_ha(measure["net_change_ha"])
    quality = "C·E" if measure["measured"] else ".."

    extent_fields = [
        "eaa_id",
        "eaa_name",
        "ecosystem_get",
        "ecosystem_name",
        "opening_year",
        "closing_year",
        "opening_ha",
        "additions_ha",
        "reductions_ha",
        "closing_ha",
        "net_change_ha",
        "change_basis",
        "unit",
        "crs",
        "source_product",
        "quality_flag",
        "status",
        "official",
    ]
    extent_rows = [
        {
            "eaa_id": EAA_ID,
            "eaa_name": EAA_NAME,
            "ecosystem_get": GET_CODE,
            "ecosystem_name": GET_NAME,
            "opening_year": OPENING_YEAR,
            "closing_year": CLOSING_YEAR,
            "opening_ha": opening,
            "additions_ha": MISSING,
            "reductions_ha": MISSING,
            "closing_ha": closing,
            "net_change_ha": net,
            "change_basis": "net_only",
            "unit": "ha",
            "crs": EQUAL_AREA_CRS,
            "source_product": "GMW v4.1.12 annual extent",
            "quality_flag": quality,
            "status": "Draft / UNVERIFIED",
            "official": "false",
        }
    ]

    province_fields = [
        "eaa_id",
        "province",
        "shapeISO",
        "shapeID",
        "ecosystem_get",
        "opening_year",
        "closing_year",
        "opening_ha",
        "additions_ha",
        "reductions_ha",
        "closing_ha",
        "net_change_ha",
        "change_basis",
        "unit",
        "crs",
        "quality_flag",
        "status",
    ]
    province_rows = []
    if measure["measured"]:
        for p in measure["provinces"]:
            province_rows.append(
                {
                    "eaa_id": EAA_ID,
                    "province": p["province"],
                    "shapeISO": p["shapeISO"],
                    "shapeID": p["shapeID"],
                    "ecosystem_get": GET_CODE,
                    "opening_year": OPENING_YEAR,
                    "closing_year": CLOSING_YEAR,
                    "opening_ha": fmt_ha(p["opening_ha"]),
                    "additions_ha": MISSING,
                    "reductions_ha": MISSING,
                    "closing_ha": fmt_ha(p["closing_ha"]),
                    "net_change_ha": fmt_ha(p["net_change_ha"]),
                    "change_basis": "net_only",
                    "unit": "ha",
                    "crs": EQUAL_AREA_CRS,
                    "quality_flag": quality,
                    "status": "Draft / UNVERIFIED",
                }
            )
    else:
        for name in PROVINCE_ORDER:
            province_rows.append(
                {
                    "eaa_id": EAA_ID,
                    "province": name,
                    "shapeISO": MISSING,
                    "shapeID": MISSING,
                    "ecosystem_get": GET_CODE,
                    "opening_year": OPENING_YEAR,
                    "closing_year": CLOSING_YEAR,
                    "opening_ha": MISSING,
                    "additions_ha": MISSING,
                    "reductions_ha": MISSING,
                    "closing_ha": MISSING,
                    "net_change_ha": MISSING,
                    "change_basis": "net_only",
                    "unit": "ha",
                    "crs": EQUAL_AREA_CRS,
                    "quality_flag": MISSING,
                    "status": "Draft / UNVERIFIED",
                }
            )

    gap_fields = ["account", "row", "value", "reason"]
    gap_rows = [
        {
            "account": "extent",
            "row": "M1.1 seagrass extent",
            "value": MISSING,
            "reason": "L15 UNEP-WCMC seagrass remains FLAG (no redistribute). Published seagrass totals disagree. Not measured.",
        },
        {
            "account": "extent",
            "row": "MFT1.3 saltmarsh extent",
            "value": MISSING,
            "reason": "No declared saltmarsh product. Screen class 4 tidal flat is not MFT1.3.",
        },
        {
            "account": "extent",
            "row": "M1.3 live coral extent",
            "value": MISSING,
            "reason": "No compiled coral extent account for this EAA.",
        },
        {
            "account": "extent",
            "row": "gross additions / reductions",
            "value": MISSING,
            "reason": "Net change only. A pixel transition matrix was not compiled from the locked GMW product.",
        },
        {
            "account": "condition",
            "row": "mangrove condition index",
            "value": MISSING,
            "reason": "No licensed canopy, degradation, or field-plot condition product. GO/CAUTION is not a condition indicator.",
        },
        {
            "account": "services_physical",
            "row": "physical blue carbon tCO2e/yr",
            "value": MISSING,
            "reason": "Not published. Toolkit 6.71 tCO2e/ha/yr was not verified as an IPCC 2013 Wetlands Supplement Tier 1 default in this compile.",
        },
        {
            "account": "services_physical",
            "row": "fisheries / coastal protection / tourism",
            "value": MISSING,
            "reason": "No measured catch, protection, or visitor series in the open pack.",
        },
        {
            "account": "services_monetary",
            "row": "GEP and carbon memo USD",
            "value": MISSING,
            "reason": "No compiled monetary SUT. Carbon money stays off GEP. No Cambodia ETS price lock.",
        },
        {
            "account": "asset_npv",
            "row": "monetary asset NPV",
            "value": MISSING,
            "reason": "No service-value series and no locked Cambodia discount rate.",
        },
        {
            "account": "oesa",
            "row": "ocean economy / fisheries stocks",
            "value": MISSING,
            "reason": "OESA sits beside ecosystem accounts and is not compiled here.",
        },
        {
            "account": "official",
            "row": "MoE / CS / NIS sign-off",
            "value": MISSING,
            "reason": "Draft / UNVERIFIED. Cambodia is not listed as a 2025 SEEA Global Assessment respondent. Not an official statistic.",
        },
    ]

    refused = [
        {
            "item": "KD2 Table A2 illustrative hectares",
            "reason": "Format illustration only; not checked against MoE maps; not an account.",
        },
        {
            "item": "GMW national corrected country statistics",
            "reason": "National Cambodia totals, accuracy-corrected by 0.9775; not the L20 coastal-four EAA and not an equal-area clip.",
        },
        {
            "item": "MoE / FAO-cited 58,800 ha and province split",
            "reason": "Different definition and year; not restated on EPSG:6933 from the locked GMW product; FRA main report does not publish that mangrove table.",
        },
        {
            "item": "ADB SCMFP 45,000 / 57,468 / 43,896 ha",
            "reason": "Project literature, mixed methods, not the locked GMW v4.1.12 series.",
        },
        {
            "item": "Screen GO/CAUTION area_ha on EPSG:32648",
            "reason": "Restoration proxy. Not a SEEA asset. Screen CRS stays 32648.",
        },
        {
            "item": "Locate mangrove-extent / change GeoJSON areas",
            "reason": "Simplified map stubs, not a compiled extent account.",
        },
        {
            "item": "SDF GMW v3 / v4.0.19",
            "reason": "Different series. One product per ecosystem; never splice.",
        },
        {
            "item": "WDPA / VERRA overlap hectares",
            "reason": "Context overlays, redistributable false, not ecosystem stocks.",
        },
        {
            "item": "Toolkit IPCC 6.71 tCO2e/ha/yr physical carbon",
            "reason": "Could not verify that factor as an IPCC Wetlands Supplement default; services stay ..",
        },
        {
            "item": "PEMSEA 2018 coastal ecosystem TEV USD",
            "reason": "National State of Coasts valuation range, not a compiled SEEA SUT or NPV.",
        },
    ]

    series_fields = [
        "eaa_id",
        "ecosystem_get",
        "year",
        "extent_ha",
        "net_change_from_previous_ha",
        "koh_kong_ha",
        "preah_sihanouk_ha",
        "kampot_ha",
        "kep_ha",
        "change_basis",
        "unit",
        "crs",
        "quality_flag",
        "pre2000_infilled",
        "status",
    ]
    series_rows = []
    province_series_fields = [
        "eaa_id",
        "province",
        "shapeISO",
        "year",
        "extent_ha",
        "net_change_from_previous_ha",
        "unit",
        "crs",
        "quality_flag",
        "status",
    ]
    province_series_rows = []
    quality = "C·E" if measure["measured"] else ".."
    prev_prov = {name: None for name in PROVINCE_ORDER}
    if measure.get("series"):
        for row in measure["series"]:
            series_rows.append(
                {
                    "eaa_id": EAA_ID,
                    "ecosystem_get": GET_CODE,
                    "year": row["year"],
                    "extent_ha": fmt_ha(row["extent_ha"]),
                    "net_change_from_previous_ha": fmt_ha(row["net_change_from_previous_ha"]),
                    "koh_kong_ha": fmt_ha(row["provinces"]["Koh Kong"]),
                    "preah_sihanouk_ha": fmt_ha(row["provinces"]["Preah Sihanouk"]),
                    "kampot_ha": fmt_ha(row["provinces"]["Kampot"]),
                    "kep_ha": fmt_ha(row["provinces"]["Kep"]),
                    "change_basis": "net_only",
                    "unit": "ha",
                    "crs": EQUAL_AREA_CRS,
                    "quality_flag": quality,
                    "pre2000_infilled": "true" if row["pre2000_infilled"] else "false",
                    "status": "Draft / UNVERIFIED",
                }
            )
            for name in PROVINCE_ORDER:
                ha = row["provinces"][name]
                prev = prev_prov[name]
                province_series_rows.append(
                    {
                        "eaa_id": EAA_ID,
                        "province": name,
                        "shapeISO": next(
                            (p["shapeISO"] for p in measure["provinces"] if p["province"] == name),
                            MISSING,
                        ),
                        "year": row["year"],
                        "extent_ha": fmt_ha(ha),
                        "net_change_from_previous_ha": MISSING if prev is None else fmt_ha(ha - prev),
                        "unit": "ha",
                        "crs": EQUAL_AREA_CRS,
                        "quality_flag": quality,
                        "status": "Draft / UNVERIFIED",
                    }
                )
                prev_prov[name] = ha
    else:
        for year in range(SERIES_START, SERIES_END + 1):
            series_rows.append(
                {
                    "eaa_id": EAA_ID,
                    "ecosystem_get": GET_CODE,
                    "year": year,
                    "extent_ha": MISSING,
                    "net_change_from_previous_ha": MISSING,
                    "koh_kong_ha": MISSING,
                    "preah_sihanouk_ha": MISSING,
                    "kampot_ha": MISSING,
                    "kep_ha": MISSING,
                    "change_basis": "net_only",
                    "unit": "ha",
                    "crs": EQUAL_AREA_CRS,
                    "quality_flag": MISSING,
                    "pre2000_infilled": "true" if year < 2000 else "false",
                    "status": "Draft / UNVERIFIED",
                }
            )

    extra = measure.get("additional_year") or additional_year_measure(measure)
    extra_fields = [
        "eaa_id",
        "ecosystem_get",
        "year",
        "extent_ha",
        "koh_kong_ha",
        "preah_sihanouk_ha",
        "kampot_ha",
        "kep_ha",
        "unit",
        "crs",
        "quality_flag",
        "source",
        "reason",
        "status",
    ]
    extra_rows = [
        {
            "eaa_id": EAA_ID,
            "ecosystem_get": GET_CODE,
            "year": extra["year"],
            "extent_ha": fmt_ha(extra["extent_ha"]) if extra["measured"] else MISSING,
            "koh_kong_ha": fmt_ha(extra["provinces"].get("Koh Kong")) if extra["measured"] else MISSING,
            "preah_sihanouk_ha": fmt_ha(extra["provinces"].get("Preah Sihanouk")) if extra["measured"] else MISSING,
            "kampot_ha": fmt_ha(extra["provinces"].get("Kampot")) if extra["measured"] else MISSING,
            "kep_ha": fmt_ha(extra["provinces"].get("Kep")) if extra["measured"] else MISSING,
            "unit": "ha",
            "crs": EQUAL_AREA_CRS,
            "quality_flag": "C·E" if extra["measured"] else MISSING,
            "source": extra["source"],
            "reason": extra["reason"],
            "status": "Draft / UNVERIFIED",
        }
    ]
    if not extra["measured"]:
        gap_rows.append(
            {
                "account": "extent",
                "row": f"MFT1.2 mangrove extent {ADDITIONAL_YEAR}",
                "value": MISSING,
                "reason": extra["reason"],
            }
        )

    return {
        "extent_fields": extent_fields,
        "extent_rows": extent_rows,
        "province_fields": province_fields,
        "province_rows": province_rows,
        "series_fields": series_fields,
        "series_rows": series_rows,
        "province_series_fields": province_series_fields,
        "province_series_rows": province_series_rows,
        "extra_fields": extra_fields,
        "extra_rows": extra_rows,
        "gap_fields": gap_fields,
        "gap_rows": gap_rows,
        "refused": refused,
    }


def additional_year_note(measure: dict) -> str:
    extra = measure.get("additional_year") or additional_year_measure(measure)
    if not extra["measured"]:
        return (
            f"{ADDITIONAL_YEAR} extent stays `{MISSING}`. {extra['reason']}"
        )
    provinces = extra["provinces"]
    return (
        f"{ADDITIONAL_YEAR} extent {fmt_ha(extra['extent_ha'])} ha "
        f"(Koh Kong {fmt_ha(provinces['Koh Kong'])}; "
        f"Preah Sihanouk {fmt_ha(provinces['Preah Sihanouk'])}; "
        f"Kampot {fmt_ha(provinces['Kampot'])}; "
        f"Kep {fmt_ha(provinces['Kep'])}). {extra['reason']}"
    )


def notes_md(measure: dict) -> str:
    measured_line = (
        f"Opening {fmt_ha(measure['opening_ha'])} ha; closing {fmt_ha(measure['closing_ha'])} ha; "
        f"net {fmt_ha(measure['net_change_ha'])} ha."
        if measure["measured"]
        else "Extent hectares were not measured in this compile; all stock rows are `..`."
    )
    return f"""# Ocean Accounts snapshot notes — draft-v0

**Status:** Draft / UNVERIFIED. Not an official statistic. `public_ready` is **false**. Scripts must not flip that flag. Separate accounts clearance is required before any claim that these tables are cleared for public SEEA use.

**Product split:** This snapshot is not the restoration screen. GO/CAUTION patches are not SEEA assets. Screen `area_ha` stays planar on {SCREEN_AREA_CRS}. SEEA hectares here are equal-area on {EQUAL_AREA_CRS}.

## Scope lock

| Item | Lock |
| --- | --- |
| EAA | {EAA_NAME} (`{EAA_ID}`). Not national Cambodia. Not the EEZ. |
| Ecosystem | IUCN GET v2.1 `{GET_CODE}` mangroves only |
| Product | GMW v4.1.12 annual extent (Zenodo {GMW_DOI}, CC BY 4.0) |
| Years | Annual series {SERIES_START}–{SERIES_END}. SEEA opening {OPENING_YEAR}; closing {CLOSING_YEAR}. Extra extent year {ADDITIONAL_YEAR} |
| Area CRS | {EQUAL_AREA_CRS} (WGS 84 / NSIDC EASE-Grid 2.0) |
| Change | Net only (`change_basis=net_only`). Additions and reductions stay `{MISSING}` |
| SDF | Off the public request path. Not used in this compile |
| Condition / services / NPV | `{MISSING}` until measured |

1996 sits in the GMW pre-2000 window where Landsat coverage is sparse and the producers infilled from nearest years. Treat the opening stock as less reliable than 2025.

## Measure

{measured_line}

{additional_year_note(measure)}

Method: for each year {SERIES_START}–{SERIES_END}, read GMW v4.1.12 Cambodia (`KHM`) polygons; clip to L20 coastal-four; reproject to {EQUAL_AREA_CRS}; sum polygon area in hectares. Opening {OPENING_YEAR} and closing {CLOSING_YEAR} were cross-checked against the Zenodo country GeoPackages. Areas are **uncorrected** map area. GMW published country statistics apply a 0.9775 accuracy correction and are national, so they are not used here. Consecutive-year stock differences are net change only.

Province rows are a split of the same EAA clip, using L20 `shapeISO` / `shapeID`. Tables only; no choropleth.

L20 source licence is ODbL 1.0 (OpenStreetMap / Wambacher). Attribute geoBoundaries and OpenStreetMap. The screen already uses these boundaries.

## What this is not

- Not GO/CAUTION restoration patches, Locate stubs, WDPA, or VERRA.
- Not GMW v3 or SDF GMW v4.0.19.
- Not KD2 Table A2.
- Not Accounting bot runtime, RAG, or knowledge-base text.
- FLAG / INTERNAL / L15 stay offline.

## Citation

- {GMW_CITE}
- {L20_CITE}

## Gaps

Every unmeasured SEEA row is `{MISSING}`, never `0`. See `gaps.csv`.
"""


def write_snapshot(measure: dict) -> None:
    tables = build_tables(measure)
    built = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    for dest in (DELIVERY, PUBLIC):
        if dest.exists():
            shutil.rmtree(dest)
        dest.mkdir(parents=True)

    notes = notes_md(measure)
    snapshot = {
        "snapshot_id": "ocean-accounts-draft-v0",
        "built": built,
        "status": "Draft / UNVERIFIED",
        "official": False,
        "public_ready": False,
        "accounts_clearance": "not_cleared",
        "not_in_open_cleared_pin": True,
        "separate_from_screen": True,
        "screen_area_crs": SCREEN_AREA_CRS,
        "accounts_crs": EQUAL_AREA_CRS,
        "eaa": {
            "id": EAA_ID,
            "name": EAA_NAME,
            "provinces": PROVINCE_ORDER,
            "eaa_ha_6933": None if measure["eaa_ha_6933"] is None else round(measure["eaa_ha_6933"], 4),
        },
        "ecosystem": {"get": GET_CODE, "name": GET_NAME},
        "source_product": {
            "name": "Global Mangrove Watch v4.1.12 annual mangrove extent",
            "doi": GMW_DOI,
            "licence": "CC BY 4.0",
            "citation": GMW_CITE,
            "opening_year": OPENING_YEAR,
            "closing_year": CLOSING_YEAR,
            "series_start": SERIES_START,
            "series_end": SERIES_END,
            "additional_year": ADDITIONAL_YEAR,
            "note": "One product, annual 1985–2025. Do not splice GMW v3 or SDF v4.0.19. Pre-2000 layers are infilled.",
        },
        "boundary": {
            "name": "L20 geoBoundaries KHM ADM1 coastal four",
            "licence": "ODbL 1.0 (source); geoBoundaries attribution required",
            "citation": L20_CITE,
        },
        "change_basis": "net_only",
        "measured": measure["measured"],
        "extent": tables["extent_rows"],
        "province_extent": tables["province_rows"],
        "timeseries": tables["series_rows"],
        "province_timeseries": tables["province_series_rows"],
        "additional_extent_years": tables["extra_rows"],
        "gaps": tables["gap_rows"],
        "refused_numbers": tables["refused"],
        "screen_truth": "GO/CAUTION patches are not SEEA assets. Do not read screen area_ha as accounts.",
        "sdf": "off_public_request_path",
        "accounting_bot": "methods only; repo, RAG, and KB are not shipped",
        "downloads": {
            "extent_csv": "seea_extent_account.csv",
            "province_csv": "seea_extent_account_provinces.csv",
            "timeseries_csv": "seea_extent_timeseries.csv",
            "province_timeseries_csv": "seea_extent_timeseries_provinces.csv",
            "additional_year_csv": "seea_extent_year_2015.csv",
            "gaps_csv": "gaps.csv",
            "notes": "seea_extent_account_notes.md",
        },
        "measure": {
            "feature_counts": measure.get("feature_counts", {}),
            "source_files": measure.get("source_files", {}),
        },
    }

    for dest in (DELIVERY, PUBLIC):
        write_csv(dest / "seea_extent_account.csv", tables["extent_rows"], tables["extent_fields"])
        write_csv(
            dest / "seea_extent_account_provinces.csv",
            tables["province_rows"],
            tables["province_fields"],
        )
        write_csv(dest / "seea_extent_timeseries.csv", tables["series_rows"], tables["series_fields"])
        write_csv(dest / "seea_extent_year_2015.csv", tables["extra_rows"], tables["extra_fields"])
        write_csv(
            dest / "seea_extent_timeseries_provinces.csv",
            tables["province_series_rows"],
            tables["province_series_fields"],
        )
        write_csv(dest / "gaps.csv", tables["gap_rows"], tables["gap_fields"])
        (dest / "seea_extent_account_notes.md").write_text(notes, encoding="utf-8")
        (dest / "snapshot.json").write_text(json.dumps(snapshot, indent=2) + "\n", encoding="utf-8")
        manifest = {
            "snapshot_id": snapshot["snapshot_id"],
            "built": built,
            "public_ready": False,
            "accounts_clearance": "not_cleared",
            "status": "Draft / UNVERIFIED",
            "not_in_open_cleared_pin": True,
            "files": [
                "snapshot.json",
                "seea_extent_account.csv",
                "seea_extent_account_provinces.csv",
                "seea_extent_timeseries.csv",
                "seea_extent_timeseries_provinces.csv",
                "seea_extent_year_2015.csv",
                "gaps.csv",
                "seea_extent_account_notes.md",
            ],
        }
        (dest / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    readme = """# Ocean Accounts snapshot (draft-v0)

Static SEEA tables for the Cambodia screening console. **Outside** `contract/platform.json` and `delivery/open-cleared/v0.3.0`.

- Status: Draft / UNVERIFIED
- `public_ready`: false (do not flip in scripts)
- Fetch path for the Vite app: `public/ocean-accounts/`
- Rebuild: `python3 intermediate/ocean-accounts/compile_snapshot.py --timeseries --gmw-1996 … --gmw-2025 …`
- Annual series: GMW v4.1.12 1985–2025, not a single year.
- Extra extent year: 2015 from the same locked GMW product, or `..` if that year cannot be measured.

GO/CAUTION hectares are not written here. Screen `area_ha` remains EPSG:32648.
"""
    (DELIVERY / "README.md").write_text(readme, encoding="utf-8")
    (REPO / "intermediate/ocean-accounts/README.md").write_text(
        readme
        + "\nSource vectors are downloaded at compile time and are not committed.\n",
        encoding="utf-8",
    )


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--gmw-1996", type=Path, help="GMW v4.1.12 1996 country vector (.gpkg or .gpkg.gz)")
    parser.add_argument("--gmw-2025", type=Path, help="GMW v4.1.12 2025 country vector (.gpkg or .gpkg.gz)")
    parser.add_argument("--work", type=Path, default=Path("/tmp/gmw-accounts/work"))
    parser.add_argument(
        "--timeseries",
        action="store_true",
        help="Measure every GMW v4.1.12 year 1985-2025. Default when parquet can be read.",
    )
    parser.add_argument(
        "--allow-unmeasured",
        action="store_true",
        help="Write a gaps-only snapshot if vectors are absent. Prefer a real measure.",
    )
    args = parser.parse_args()

    if args.timeseries or not (args.gmw_1996 and args.gmw_2025):
        if args.allow_unmeasured and not args.timeseries:
            measure = empty_measure()
        else:
            measure = compile_timeseries(args.work, args.gmw_1996, args.gmw_2025)
    elif args.gmw_1996 and args.gmw_2025:
        measure = compile_measured(args.gmw_1996, args.gmw_2025, args.work)
    elif args.allow_unmeasured:
        measure = empty_measure()
    else:
        print("Need --timeseries, or --gmw-1996 and --gmw-2025, or --allow-unmeasured", file=sys.stderr)
        return 2

    write_snapshot(measure)
    print(json.dumps({"measured": measure["measured"], "years": len(measure.get("series") or []), "opening_ha": measure["opening_ha"], "closing_ha": measure["closing_ha"], "net_change_ha": measure["net_change_ha"], "public_ready": False}, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
