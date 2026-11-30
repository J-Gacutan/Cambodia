#!/usr/bin/env python3
"""Build open-cleared GO ± CAUTION GeoJSON bundle (≥ MMU) for MapLibre MVP.

Reads ``inputs/screen-layers/L_class_10m/class_step3.tif`` (EPSG:32648, 10 m),
keeps GO classes 6/8 and (by default) CAUTION classes 4/5/7/9, sieves patches
smaller than MMU 0.5 ha, polygonises, attributes for the delivery contract, and
writes under ``delivery/open-cleared/<version>/`` (never under FLAG staging).

On thin clones without the class GeoTIFF, pass ``--sample-stub`` to emit an
illustrative FeatureCollection from case-study windows A/C (not production).

Licence: class raster inherits FLAG/INTERNAL until the register clears the
intended use (bead ``khm-i6e.2``). This script always sets
``public_ready: false`` in the manifest; do not flip that without the gate.
"""

from __future__ import annotations

import argparse
import hashlib
import json
import math
from datetime import datetime, timezone
from pathlib import Path

import numpy as np
from shapely.geometry import mapping, shape
from shapely.ops import transform as shp_transform
from shapely.geometry import box

ROOT = Path(__file__).resolve().parents[2]
LAYERS = ROOT / "inputs" / "screen-layers"
CLASS_TIF = LAYERS / "L_class_10m" / "class_step3.tif"
CASES_JSON = LAYERS / "L_class_10m" / "visualizations" / "step3-case-studies.json"
L20 = LAYERS / "L20" / "coastal-four-provinces.geojson"
DELIVERY = ROOT / "delivery" / "open-cleared"

RES_M = 10.0
MMU_HA = 0.5
MMU_PX = int(round(MMU_HA * 10_000 / (RES_M * RES_M)))  # 50
NODATA = 255

CLASS_META = {
    4: {"class_name": "caution_tidal_flat", "suitability": "caution"},
    5: {"class_name": "caution_other_converted", "suitability": "caution"},
    6: {"class_name": "go_inactive_pond", "suitability": "go"},
    7: {"class_name": "caution_active_pond", "suitability": "caution"},
    8: {"class_name": "go_open_or_accreted", "suitability": "go"},
    9: {"class_name": "caution_history_unproven", "suitability": "caution"},
}
GO_CLASSES = {6, 8}
CAUTION_CLASSES = {4, 5, 7, 9}

# Physical / land-cover screen only — never planting permission.
PRODUCT_BANNER = (
    "Physical / land-cover suitability proxy only. GO = worth a field look. "
    "Not MoE zoning, tenure clearance, planting permission, or a carbon outcome."
)

# P2 open-cleared Pages banner (class 8 ± 4 only — no pond/FLAG geometries).
OPEN_CLEARED_BANNER = (
    "Physical / land-cover suitability proxy only (open-cleared class 8 ± 4). "
    "GO = worth a field look. Not MoE zoning, tenure clearance, planting permission, "
    "or a carbon outcome. Non-commercial / research use. Attribution: GMW, Dynamic World, "
    "Murray Global Intertidal Change, geoBoundaries (see bundle README)."
)

REGISTER_ID = "note3b-step3-class"
LICENCE_PLAIN = (
    "Derived from class_step3 (FLAG/INTERNAL upstreams may apply). "
    "Not cleared for public redistribution until licence gate (khm-i6e.2)."
)
OPEN_CLEARED_LICENCE_PLAIN = (
    "Open-cleared derivative: Note 3b class 8 (GO open/accreted) and class 4 (CAUTION tidal flat) "
    "only. Upstream: GMW v3 (CC BY 4.0), Dynamic World (CC BY 4.0), Murray Global Intertidal "
    "Change (CC BY 4.0), geoBoundaries ADM1 (CC BY 4.0). No Jiang/Clark pond geometries. "
    "Non-commercial / research posture (khm-i6e.2 P2, 24 Nov 2026)."
)


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def sha256_file(path: Path) -> str | None:
    if not path.is_file():
        return None
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1 << 20), b""):
            h.update(chunk)
    return h.hexdigest()


def sieve_binary(mask: np.ndarray, min_pixels: int) -> np.ndarray:
    """Drop connected components smaller than min_pixels (8-connectivity)."""
    from rasterio import features

    if min_pixels <= 1:
        return mask
    sieved = features.sieve(mask.astype("uint8"), size=min_pixels, connectivity=8)
    return (sieved > 0).astype("uint8")


def to_wgs84(geom, src_crs):
    from pyproj import Transformer

    transformer = Transformer.from_crs(src_crs, "EPSG:4326", always_xy=True)

    def _xy(x, y, z=None):
        lon, lat = transformer.transform(x, y)
        return (lon, lat) if z is None else (lon, lat, z)

    return shp_transform(_xy, geom)


def province_lookup(provinces_gdf, geom_wgs84):
    """Return shapeName of coastal province with largest intersection, else None.

    Border patches can touch more than one ADM1. First-intersect followed L20
    file order (Koh Kong, Kep, Kampot, Preah Sihanouk) and mislabeled ~21
    patches for the Read place filter. Match clip_go_caution_to_cambodia.province_for.
    """
    if provinces_gdf is None or geom_wgs84.is_empty:
        return None
    hits = provinces_gdf[provinces_gdf.intersects(geom_wgs84)]
    if hits.empty:
        return None
    best = None
    best_area = -1.0
    for _, row in hits.iterrows():
        area = float(row.geometry.intersection(geom_wgs84).area)
        if area > best_area:
            best_area = area
            best = str(row["shapeName"])
    return best


def feature_props(
    *,
    fid: str,
    class_id: int,
    area_ha: float,
    province: str | None,
    source: str,
    stub: bool,
    open_cleared: bool = False,
) -> dict:
    meta = CLASS_META[class_id]
    return {
        "id": fid,
        "class_id": class_id,
        "class_name": meta["class_name"],
        "suitability": meta["suitability"],
        "area_ha": round(float(area_ha), 4),
        "mmu_ha": MMU_HA,
        "province": province,
        "evidence_class": "derived_screen",
        "register_id": REGISTER_ID,
        "licence_plain": OPEN_CLEARED_LICENCE_PLAIN if open_cleared else LICENCE_PLAIN,
        "licence_spdx": "CC-BY-4.0" if open_cleared else None,
        "redistributable": bool(open_cleared),
        "public_ready": bool(open_cleared),
        "source_raster": source,
        "product_banner": OPEN_CLEARED_BANNER if open_cleared else PRODUCT_BANNER,
        "stub": stub,
    }


def _round_coords(obj, nd: int = 5):
    """Round nested GeoJSON coordinates (≈1 m at equator for nd=5)."""
    if isinstance(obj, (list, tuple)):
        if obj and isinstance(obj[0], (int, float)):
            return [round(float(x), nd) for x in obj]
        return [_round_coords(x, nd) for x in obj]
    return obj


def compact_feature_collection(fc: dict, *, coord_decimals: int = 5) -> dict:
    """Drop indent bloat and quantise coordinates for git-safe GeoJSON."""
    out = {"type": "FeatureCollection", "features": []}
    for feat in fc.get("features", []):
        geom = feat.get("geometry")
        if geom and "coordinates" in geom:
            geom = {
                **geom,
                "coordinates": _round_coords(geom["coordinates"], coord_decimals),
            }
        out["features"].append(
            {
                "type": "Feature",
                "properties": feat.get("properties", {}),
                "geometry": geom,
            }
        )
    return out


def write_bundle(
    out_dir: Path,
    *,
    version: str,
    stub: bool,
    completeness: str,
    features_fc: dict,
    cases: list | None,
    source_sha: str | None,
    notes: list[str],
    open_cleared: bool = False,
    class_ids: set[int] | None = None,
):
    layers_dir = out_dir / "layers"
    layers_dir.mkdir(parents=True, exist_ok=True)
    schema_dir = out_dir / "schema"
    schema_dir.mkdir(parents=True, exist_ok=True)

    go_caut_path = layers_dir / "go-caution.geojson"
    # Compact + 5-dp coords keeps full GO±CAUTION under GitHub's soft size limit.
    fc_out = compact_feature_collection(features_fc) if not stub else features_fc
    if stub:
        go_caut_path.write_text(json.dumps(fc_out, indent=2) + "\n")
    else:
        go_caut_path.write_text(json.dumps(fc_out, separators=(",", ":")) + "\n")
    features_fc = fc_out  # stats / counts use the written geometry set
    ids = sorted(class_ids) if class_ids else sorted(GO_CLASSES | CAUTION_CLASSES)
    title = (
        "GO class 8 ± CAUTION class 4 (≥ MMU) — open-cleared"
        if open_cleared
        else "GO ± CAUTION patches (≥ MMU)"
    )
    layer_index = [
        {
            "id": "go-caution",
            "title": title,
            "kind": "overlay",
            "file": "layers/go-caution.geojson",
            "crs": "EPSG:4326",
            "suitability_filter": sorted(
                {CLASS_META[c]["suitability"] for c in ids if c in CLASS_META}
            ),
            "evidence_class": "derived_screen",
            "register_id": REGISTER_ID,
            "licence_plain": OPEN_CLEARED_LICENCE_PLAIN if open_cleared else LICENCE_PLAIN,
            "licence_spdx": "CC-BY-4.0" if open_cleared else None,
            "redistributable": bool(open_cleared),
            "public_ready": bool(open_cleared),
            "default_visible": True,
            "note": OPEN_CLEARED_BANNER if open_cleared else PRODUCT_BANNER,
            "stub": stub,
            "classes_included": ids,
        }
    ]
    (layers_dir / "index.json").write_text(json.dumps(layer_index, indent=2) + "\n")

    if cases is not None:
        cases_dir = out_dir / "cases"
        cases_dir.mkdir(parents=True, exist_ok=True)
        (cases_dir / "cases.json").write_text(json.dumps(cases, indent=2) + "\n")

    schema = {
        "feature_properties": {
            "id": "stable feature id (string)",
            "class_id": "Note 3b class code: GO 6|8; CAUTION 4|5|7|9",
            "class_name": "snake_case class label",
            "suitability": "go | caution",
            "area_ha": "planar area on EPSG:32648 before WGS84 export",
            "mmu_ha": "minimum mapping unit applied at vectorise (0.5)",
            "province": "Koh Kong | Preah Sihanouk | Kampot | Kep | null",
            "evidence_class": "derived_screen",
            "register_id": REGISTER_ID,
            "licence_plain": "human licence line; never imply public clear",
            "licence_spdx": "null until open-cleared",
            "redistributable": False,
            "public_ready": False,
            "source_raster": "path or 'sample-stub'",
            "product_banner": "must surface in MapLibre UI",
            "stub": "true when not from full class_step3.tif",
        },
        "maplibre_hint": {
            "source_layer": "go-caution",
            "paint_by": "suitability",
            "go_color": "#0099AA",
            "caution_color": "#C4A35A",
            "filter_example": ["in", ["get", "suitability"], ["literal", ["go", "caution"]]],
        },
    }
    (schema_dir / "feature-properties.json").write_text(json.dumps(schema, indent=2) + "\n")

    n_go = sum(1 for f in features_fc["features"] if f["properties"]["suitability"] == "go")
    n_caut = sum(1 for f in features_fc["features"] if f["properties"]["suitability"] == "caution")
    ha_go = sum(f["properties"]["area_ha"] for f in features_fc["features"] if f["properties"]["suitability"] == "go")
    ha_caut = sum(
        f["properties"]["area_ha"] for f in features_fc["features"] if f["properties"]["suitability"] == "caution"
    )

    ids = sorted(class_ids) if class_ids else sorted(GO_CLASSES | CAUTION_CLASSES)
    go_ids = sorted(c for c in ids if c in GO_CLASSES)
    caution_ids = sorted(c for c in ids if c in CAUTION_CLASSES)
    banner = OPEN_CLEARED_BANNER if open_cleared else PRODUCT_BANNER
    manifest = {
        "version": version,
        "built": utc_now(),
        "stub": stub,
        "completeness": completeness,
        "public_ready": bool(open_cleared),
        "licence_gate": "cleared_p2_open_pages" if open_cleared else "blocked_pending_khm-i6e.2",
        "product_banner": banner,
        "crs_geometry": "EPSG:4326",
        "source_grid": "EPSG:32648",
        "resolution_m": RES_M,
        "mmu_ha": MMU_HA,
        "mmu_pixels": MMU_PX,
        "classes_included": {
            "go": go_ids,
            "caution": caution_ids,
        },
        "open_cleared": bool(open_cleared),
        "share_path": "P2" if open_cleared else None,
        "source_raster": str(CLASS_TIF.relative_to(ROOT)) if CLASS_TIF.is_file() else None,
        "source_raster_sha256": source_sha,
        "families": ["layers", "cases", "schema"],
        "stats": {
            "feature_count": len(features_fc["features"]),
            "go_features": n_go,
            "caution_features": n_caut,
            "go_ha": round(ha_go, 4),
            "caution_ha": round(ha_caut, 4),
        },
        "notes": notes,
        "path_policy": (
            "Ship only under delivery/open-cleared/. Do not copy FLAG rasters or "
            "inputs/screen-layers binaries into this tree or a public remote."
        ),
        "attribution": (
            [
                "Global Mangrove Watch (CC BY 4.0)",
                "Dynamic World (CC BY 4.0)",
                "Murray Global Intertidal Change (CC BY 4.0)",
                "geoBoundaries KHM ADM1 / L20 coastal provinces (CC BY 4.0)",
            ]
            if open_cleared
            else None
        ),
    }
    (out_dir / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n")

    ready_label = "true" if open_cleared else "false"
    readme = f"""# Open-cleared GO ± CAUTION bundle `{version}`

**Status:** stub={stub} · completeness=`{completeness}` · **public_ready={ready_label}**

{banner}

## Contents

| Path | Role |
| --- | --- |
| `manifest.json` | Version, licence gate, stats |
| `layers/go-caution.geojson` | MapLibre FeatureCollection (EPSG:4326) |
| `layers/index.json` | Layer catalogue (LKA-style fields) |
| `cases/cases.json` | Case A–C bookmarks (when present) |
| `schema/feature-properties.json` | Attribute contract for MVP |

## Build

```bash
# Full stack (host with class_step3.tif):
python3 intermediate/screen-build/build_open_cleared_go_bundle.py

# Thin clone / CI without raster:
python3 intermediate/screen-build/build_open_cleared_go_bundle.py --sample-stub
```

## Licence

Do **not** mark public-ready or push to public Pages until bead `khm-i6e.2`
clears FLAG inheritance for this derivative. Bundle stays INTERNAL / gated.

## Notes

{chr(10).join("- " + n for n in notes)}
"""
    (out_dir / "README.md").write_text(readme)


def load_provinces():
    if not L20.is_file():
        return None
    import geopandas as gpd

    return gpd.read_file(L20).to_crs("EPSG:4326")


def cambodia_mask(provinces_gdf):
    """Union of L20 coastal provinces — clip Viet Nam spill at build time."""
    if provinces_gdf is None:
        return None
    from shapely.ops import unary_union

    return unary_union(provinces_gdf.geometry.values)


def load_cases() -> list:
    if not CASES_JSON.is_file():
        return []
    return json.loads(CASES_JSON.read_text())


def build_from_raster(
    *,
    include_caution: bool,
    version: str,
    out_dir: Path,
    class_ids: set[int] | None = None,
    open_cleared: bool = False,
) -> None:
    import rasterio
    from rasterio import features as rio_features
    from rasterio.transform import xy as rio_xy

    if class_ids is not None:
        classes = set(class_ids)
        unknown = classes - set(CLASS_META)
        if unknown:
            raise SystemExit(f"Unknown class ids: {sorted(unknown)}")
    else:
        classes = set(GO_CLASSES)
        if include_caution:
            classes |= CAUTION_CLASSES

    if open_cleared and classes - {4, 8}:
        raise SystemExit(
            f"--open-cleared requires classes ⊆ {{4, 8}}; got {sorted(classes)}. "
            "Pond/FLAG classes must not enter a public_ready bundle."
        )

    provinces = load_provinces()
    khm_mask = cambodia_mask(provinces)
    cases = load_cases()
    # Open-cleared Pages: keep narrative cases A (class 8) and C (class 4); drop B (class 2).
    if open_cleared and cases:
        cases = [c for c in cases if c.get("id") in ("A", "C")]
    source_rel = str(CLASS_TIF.relative_to(ROOT))
    source_sha = sha256_file(CLASS_TIF)

    with rasterio.open(CLASS_TIF) as ds:
        data = ds.read(1)
        transform = ds.transform
        crs = ds.crs
        nodata = ds.nodata if ds.nodata is not None else NODATA

    feats = []
    seq = 0
    for class_id in sorted(classes):
        mask = (data == class_id).astype("uint8")
        if nodata is not None:
            mask[data == nodata] = 0
        mask = sieve_binary(mask, MMU_PX)
        if not mask.any():
            continue
        for geom, val in rio_features.shapes(mask, mask=mask.astype(bool), transform=transform):
            if int(val) != 1:
                continue
            g = shape(geom)
            if g.is_empty:
                continue
            g84 = to_wgs84(g, crs)
            if not g84.is_valid:
                g84 = g84.buffer(0)
            if khm_mask is not None:
                if not g84.intersects(khm_mask):
                    continue
                g84 = g84.intersection(khm_mask)
                if not g84.is_valid:
                    g84 = g84.buffer(0)
                if g84.is_empty or g84.geom_type not in ("Polygon", "MultiPolygon"):
                    continue
                from pyproj import Transformer

                inv = Transformer.from_crs("EPSG:4326", crs, always_xy=True)

                def _back(x, y, z=None):
                    xx, yy = inv.transform(x, y)
                    return (xx, yy) if z is None else (xx, yy, z)

                g_m = shp_transform(_back, g84)
                area_ha = g_m.area / 10_000.0
            else:
                area_ha = g.area / 10_000.0
            if area_ha < MMU_HA - 1e-9:
                continue
            seq += 1
            fid = f"c{class_id}-{seq:05d}"
            province = province_lookup(provinces, g84)
            feats.append(
                {
                    "type": "Feature",
                    "properties": feature_props(
                        fid=fid,
                        class_id=class_id,
                        area_ha=area_ha,
                        province=province,
                        source=source_rel,
                        stub=False,
                        open_cleared=open_cleared,
                    ),
                    "geometry": mapping(g84),
                }
            )

    fc = {"type": "FeatureCollection", "features": feats}
    notes = [
        f"Vectorised from {source_rel} with MMU {MMU_HA} ha ({MMU_PX} px).",
        f"Classes included: {sorted(classes)}.",
        "Clipped to L20 coastal four provinces (Cambodia only).",
    ]
    if open_cleared:
        notes.extend(
            [
                "P2 open-cleared (khm-i6e.2, 24 Nov 2026): class 8 ± 4 only; no pond/FLAG geometries.",
                "public_ready=true for public GitHub Pages (non-commercial / research).",
                "Cases A and C only (class 8 / 4). Case B omitted (class 2 / pond-shaped).",
            ]
        )
    else:
        notes.append("public_ready remains false until khm-i6e.2.")
    write_bundle(
        out_dir,
        version=version,
        stub=False,
        completeness="full_raster_vectorised",
        features_fc=fc,
        cases=cases or None,
        source_sha=source_sha,
        notes=notes,
        open_cleared=open_cleared,
        class_ids=classes,
    )


def square_around(lon: float, lat: float, area_ha: float):
    """Axis-aligned square in WGS84 approx, sized to area_ha at ~11°N."""
    # metres per degree
    m_per_deg_lat = 111_320.0
    m_per_deg_lon = 111_320.0 * math.cos(math.radians(lat))
    side_m = math.sqrt(max(area_ha, MMU_HA) * 10_000.0)
    dlon = (side_m / 2.0) / m_per_deg_lon
    dlat = (side_m / 2.0) / m_per_deg_lat
    return box(lon - dlon, lat - dlat, lon + dlon, lat + dlat)


def build_sample_stub(*, version: str, out_dir: Path) -> None:
    """Illustrative polygons from case windows A (GO) and C (CAUTION). Not production."""
    cases = load_cases()
    by_id = {c["id"]: c for c in cases}
    provinces = load_provinces()
    feats = []

    # Case A — GO open/accreted focus (class 8)
    a = by_id.get("A") or {
        "id": "A",
        "lon": 103.5857,
        "lat": 11.176,
        "focus": 8,
        "focus_ha": 189.93,
        "place": "Peam Krasaop hinterland, Koh Kong",
    }
    g_a = square_around(a["lon"], a["lat"], float(a["focus_ha"]))
    feats.append(
        {
            "type": "Feature",
            "properties": {
                **feature_props(
                    fid="sample-A-go-open-accreted",
                    class_id=int(a["focus"]),
                    area_ha=float(a["focus_ha"]),
                    province=province_lookup(provinces, g_a) or "Koh Kong",
                    source="sample-stub",
                    stub=True,
                ),
                "case_id": "A",
                "place": a.get("place"),
                "note": "SAMPLE: axis-aligned square sized to case A focus_ha — not raster vectorisation.",
            },
            "geometry": mapping(g_a),
        }
    )

    # Case C — CAUTION tidal flat (class 4)
    c = by_id.get("C") or {
        "id": "C",
        "lon": 103.8624,
        "lat": 10.6436,
        "focus": 4,
        "focus_ha": 382.42,
        "place": "Preah Sihanouk / Kampot coast",
    }
    g_c = square_around(c["lon"], c["lat"], float(c["focus_ha"]))
    feats.append(
        {
            "type": "Feature",
            "properties": {
                **feature_props(
                    fid="sample-C-caution-tidal-flat",
                    class_id=int(c["focus"]),
                    area_ha=float(c["focus_ha"]),
                    province=province_lookup(provinces, g_c),
                    source="sample-stub",
                    stub=True,
                ),
                "case_id": "C",
                "place": c.get("place"),
                "note": "SAMPLE: axis-aligned square sized to case C focus_ha — not raster vectorisation.",
            },
            "geometry": mapping(g_c),
        }
    )

    # Tiny GO inactive-pond placeholder near case A (schema demo for class 6)
    g6 = square_around(a["lon"] + 0.02, a["lat"] - 0.015, 1.2)
    feats.append(
        {
            "type": "Feature",
            "properties": {
                **feature_props(
                    fid="sample-go-inactive-pond-demo",
                    class_id=6,
                    area_ha=1.2,
                    province=province_lookup(provinces, g6) or "Koh Kong",
                    source="sample-stub",
                    stub=True,
                ),
                "note": "SAMPLE: synthetic class-6 patch for MapLibre attribute demo (≥ MMU).",
            },
            "geometry": mapping(g6),
        }
    )

    fc = {"type": "FeatureCollection", "features": feats}
    write_bundle(
        out_dir,
        version=version,
        stub=True,
        completeness="sample_stub_no_raster",
        features_fc=fc,
        cases=cases or None,
        source_sha=None,
        notes=[
            f"class_step3.tif missing at {CLASS_TIF.relative_to(ROOT)}; sample stub only.",
            "Re-run without --sample-stub on a host with the full screen stack.",
            "Follow-up bead: host-with-full-stack vectorise (see bd).",
            "public_ready remains false until khm-i6e.2.",
        ],
    )


def parse_args():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument(
        "--version",
        default="v0.1.0-stub",
        help="Bundle directory name under delivery/open-cleared/ (default: v0.1.0-stub)",
    )
    p.add_argument(
        "--out",
        type=Path,
        default=None,
        help="Override output directory (default: delivery/open-cleared/<version>)",
    )
    p.add_argument(
        "--sample-stub",
        action="store_true",
        help="Emit case-window sample GeoJSON when class_step3.tif is absent (or force sample).",
    )
    p.add_argument(
        "--go-only",
        action="store_true",
        help="Vectorise GO classes only (omit CAUTION).",
    )
    p.add_argument(
        "--classes",
        default=None,
        help="Comma-separated Note 3b class ids to vectorise (e.g. 8,4 for P2 open-cleared).",
    )
    p.add_argument(
        "--open-cleared",
        action="store_true",
        help="P2 Pages bundle: require classes ⊆ {4,8}, set public_ready=true, attribution.",
    )
    p.add_argument(
        "--force-sample",
        action="store_true",
        help="Force sample stub even if class_step3.tif exists.",
    )
    return p.parse_args()


def main():
    args = parse_args()
    out_dir = args.out or (DELIVERY / args.version)
    include_caution = not args.go_only
    class_ids = None
    if args.classes:
        class_ids = {int(x.strip()) for x in args.classes.split(",") if x.strip()}
    if args.open_cleared and class_ids is None:
        class_ids = {8, 4}

    if args.force_sample or args.sample_stub or not CLASS_TIF.is_file():
        if not CLASS_TIF.is_file():
            print(f"WARN: missing {CLASS_TIF}; building sample stub.", flush=True)
        if args.open_cleared:
            raise SystemExit("--open-cleared requires class_step3.tif (no sample stub).")
        build_sample_stub(version=args.version, out_dir=out_dir)
        print("WROTE", out_dir, "(sample stub)", flush=True)
        return

    build_from_raster(
        include_caution=include_caution,
        version=args.version,
        out_dir=out_dir,
        class_ids=class_ids,
        open_cleared=args.open_cleared,
    )
    print("WROTE", out_dir, "(full vectorise)", flush=True)


if __name__ == "__main__":
    main()
