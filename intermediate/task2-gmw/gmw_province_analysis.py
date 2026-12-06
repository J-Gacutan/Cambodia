#!/usr/bin/env python3
"""
Task 2 Annex: Global Mangrove Watch (GMW v4.1.12) mangrove extent and change by coastal province,
with maps for the Task 2 outline.

Inputs (all held in the repo, see intermediate/screen-build/phase-0-licence-register.md):
  - GMW v4.1.12 annual extent stack, five coastal 1-degree tiles, 41 bands = 1985..2025 (CC BY 4.0)
  - geoBoundaries KHM ADM1, four coastal provinces (gbOpen, ODbL 1.0 / CC BY 4.0 compliant)
  - VCS 1748, 5584, 5071 boundaries (Verra registry KML extracts; outlines only)

Areas are mapped areas: pixel counts times the true area of each ~30 m geographic pixel at its
latitude. They are NOT corrected with GMW's global 0.9775 factor, which is for country totals.

Outputs: CSV of areas, and PNG maps, into the Task 2 outline folder (maps/).
"""

from pathlib import Path

import geopandas as gpd
import matplotlib
import matplotlib.ticker
import numpy as np
import pandas as pd
import rasterio
from rasterio.features import geometry_mask
from rasterio.merge import merge

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.colors import ListedColormap  # noqa: E402
from matplotlib.patches import Patch  # noqa: E402
from matplotlib.lines import Line2D  # noqa: E402
import sys  # noqa: E402

sys.path.insert(0, str(Path.home() / "Documents/GitHub/0. SKILLS LIBRARY/.claude/skills/map-figure/scripts"))
import map_elements as me  # noqa: E402  map-figure skill: scale bar, north arrow, inset, overlap check

ROOT = Path(__file__).resolve().parents[2]
TILES = sorted((ROOT / "inputs/screen-layers/L1/gmw_mng_ext_v4112_stack").glob("*.tif"))
PROV = ROOT / "inputs/screen-layers/L20/coastal-four-provinces.geojson"
VCS = {
    "VCS 5584": ROOT / "inputs/vcs-5584-krasop-blue-carbon-boundary.kml",
    "VCS 5071": ROOT / "inputs/vcs-5071-kep-kampot-boundary.kml",
}
OUT = ROOT / "deliverables/KD2 - Project idea note/02 - Draft/maps"
ADM1 = ROOT / "inputs/screen-layers/L20/geoBoundaries-KHM-ADM1.geojson"
NE0 = ROOT / "inputs/screen-layers/L_ne_admin0/ne_10m_admin_0_countries.shp"
SEA, LAND, FOREIGN = "#E3EEF6", "#F4F4F1", "#E2E2DE"
YEARS = [1996, 2010, 2020, 2025]
BAND = {y: y - 1985 + 1 for y in range(1985, 2026)}
CI_BLUE = "#0386C5"


def load_years(years):
    srcs = [rasterio.open(t) for t in TILES]
    arr, transform = merge(srcs, indexes=[BAND[y] for y in years])
    crs = srcs[0].crs
    for s in srcs:
        s.close()
    return {y: arr[i] == 1 for i, y in enumerate(years)}, transform, crs


def pixel_area_ha(transform, shape):
    rows = np.arange(shape[0])
    lat = transform.f + (rows + 0.5) * transform.e
    dx = abs(transform.a) * 111_320 * np.cos(np.radians(lat))
    dy = abs(transform.e) * 110_574
    return (dx * dy / 10_000)[:, None]  # ha per pixel, by row


def main():
    OUT.mkdir(parents=True, exist_ok=True)
    prov = gpd.read_file(PROV)
    name_col = "shapeName" if "shapeName" in prov.columns else prov.columns[0]
    ext, transform, crs = load_years(YEARS)
    prov = prov.to_crs(crs)
    shape = next(iter(ext.values())).shape
    pa = pixel_area_ha(transform, shape)

    rows = []
    masks = {}
    for _, p in prov.iterrows():
        inside = ~geometry_mask([p.geometry], out_shape=shape, transform=transform)
        masks[p[name_col]] = inside
        r = {"province": p[name_col]}
        for y in YEARS:
            r[f"mangrove_{y}_ha"] = float((ext[y] & inside).astype(float).__mul__(pa).sum())
        loss = ext[2010] & ~ext[2025] & inside
        gain = ~ext[2010] & ext[2025] & inside
        r["loss_2010_2025_ha"] = float((loss * pa).sum())
        r["gain_2010_2025_ha"] = float((gain * pa).sum())
        r["net_2010_2025_ha"] = r["mangrove_2025_ha"] - r["mangrove_2010_ha"]
        r["net_2010_2025_pct"] = 100 * r["net_2010_2025_ha"] / r["mangrove_2010_ha"]
        r["net_1996_2025_pct"] = 100 * (r["mangrove_2025_ha"] - r["mangrove_1996_ha"]) / r["mangrove_1996_ha"]
        rows.append(r)
    df = pd.DataFrame(rows).sort_values("mangrove_2025_ha", ascending=False)
    tot = df.drop(columns="province").sum(numeric_only=True)
    tot["province"] = "Four coastal provinces"
    tot["net_2010_2025_pct"] = 100 * tot["net_2010_2025_ha"] / tot["mangrove_2010_ha"]
    tot["net_1996_2025_pct"] = 100 * (tot["mangrove_2025_ha"] - tot["mangrove_1996_ha"]) / tot["mangrove_1996_ha"]
    df = pd.concat([df, tot.to_frame().T], ignore_index=True)
    df.round(1).to_csv(OUT / "gmw_v4112_coastal_province_mangrove.csv", index=False)
    print(df.round(1).to_string(index=False))

    vcs = {k: gpd.read_file(v, driver="KML").to_crs(crs) for k, v in VCS.items() if v.exists()}
    left, top = transform.c, transform.f
    extent_all = [left, left + transform.a * shape[1], top + transform.e * shape[0], top]

    any_prov = np.logical_or.reduce(list(masks.values()))
    vcs = {k: gpd.GeoSeries([g.geometry.make_valid().union_all()], crs=crs) for k, g in vcs.items()}

    khm = gpd.read_file(ADM1).to_crs(crs)
    nation = gpd.GeoSeries([khm.union_all()], crs=crs)
    ne = gpd.read_file(NE0).to_crs(crs)
    neigh = ne[ne.ADM0_A3.isin(["THA", "VNM", "LAO"])]
    reports = {}

    def base(ax, xlim, ylim):
        ax.set_facecolor(SEA)
        neigh.plot(ax=ax, facecolor=FOREIGN, edgecolor="#AAAAAA", linewidth=0.4)
        khm.plot(ax=ax, facecolor=LAND, edgecolor="#BBBBBB", linewidth=0.3)
        ax.set_xlim(*xlim), ax.set_ylim(*ylim)
        ax.set_aspect(1 / np.cos(np.radians(np.mean(ylim))))

    def furniture(ax, key_layers, legend_handles, focus, name, zooms=(), inset_loc="upper right"):
        # House layout (map-figure skill): locator inset top right, north arrow top left,
        # legend stacked above the scale bar at bottom right; zoom insets float over empty sea.
        ins = me.add_locator_inset(ax, nation, focus, loc=inset_loc, width=0.27, height=0.27,
                                   neighbours=neigh, label="Cambodia", sea_color="white", flush=True)
        sb, _ = me.add_scale_bar(ax, loc="lower right", segments=4)
        leg = me.add_legend_flush(ax, legend_handles, loc="lower left")
        me.add_graticule(ax)
        avoid = [leg, ins] + sb
        na = me.add_north_arrow(ax, loc="upper right" if inset_loc == "upper left" else "upper left")
        arts = {"legend": leg, "inset": ins, "north arrow": na[0]}
        for i, (bounds, rect, draw, title) in enumerate(zooms):
            arts[f"zoom {title}"] = me.add_zoom_inset(ax, bounds, rect, draw, title=title)
            avoid.append(arts[f"zoom {title}"])
        for code, nm in (("THA", "THAILAND"), ("VNM", "VIET NAM")):
            me.label_inside(ax, neigh[neigh.ADM0_A3 == code], nm, avoid=avoid, fontsize=7, color="#777777", zorder=5)
        for t in ax.texts:
            if t.get_text() not in ("N",):
                me.halo(t)
            arts.setdefault(f"label {t.get_text()}", t)
        rep = me.overlap_report(ax, arts, key_layers)
        reports[name] = rep
        me.assert_clear(rep, max_frac=0.02)

    # Map 1: coastal provinces, mangrove 2025, VCS outlines, with locator inset
    fig, ax = plt.subplots(figsize=(7.5, 7.5), dpi=220)
    b = prov.total_bounds
    base(ax, (b[0] - 0.80, b[2] + 0.30), (b[1] - 0.45, b[3] + 0.30))
    styles = [":", "-"]

    def draw_b1(a, lw=1.1):
        prov.plot(ax=a, facecolor=LAND, edgecolor="#555555", linewidth=0.7)
        m = np.ma.masked_where(~(ext[2025] & any_prov), ext[2025])
        a.imshow(m, extent=extent_all, cmap=ListedColormap(["#2E7D32"]), interpolation="nearest", zorder=3)
        for (k, g), ls in zip(vcs.items(), styles):
            g.boundary.plot(ax=a, color=CI_BLUE, linewidth=lw, linestyle=ls, zorder=4)

    def draw_zoom(a):
        a.set_facecolor(SEA)
        neigh.plot(ax=a, facecolor=FOREIGN, edgecolor="#AAAAAA", linewidth=0.4)
        khm.plot(ax=a, facecolor=LAND, edgecolor="#BBBBBB", linewidth=0.3)
        draw_b1(a, lw=1.4)

    draw_b1(ax)
    # province labels in empty land, nudged off mangrove
    lab_xy = {"Koh Kong": (103.55, 11.75), "Preah Sihanouk": (103.62, 10.68),
              "Kampot": (104.35, 10.95), "Kep": (104.33, 10.62)}
    for n, (x, y) in lab_xy.items():
        ax.text(x, y, n, fontsize=8, ha="center", color="#333333", zorder=5)
    ax.text(102.80, 10.15, "Gulf of Thailand", fontsize=8, color="#5A7FA0", style="italic", ha="center", zorder=5)
    key = [("mangrove 2025", (ext[2025] & any_prov, extent_all))] + [(k, g) for k, g in vcs.items()]
    handles = [Patch(color="#2E7D32", label="Mangrove 2025 (GMW v4.1.12)")] + [
        Line2D([], [], color=CI_BLUE, linestyle=ls, label=f"{k} project boundary") for k, ls in zip(vcs, styles)] + [
        Patch(facecolor=LAND, edgecolor="#555555", label="Coastal province")]
    def zb(g, pad):
        x0, y0, x1, y1 = g.total_bounds
        return (x0 - pad, y0 - pad, x1 + pad, y1 + pad)
    zooms = []
    if "VCS 5584" in vcs:
        zooms.append((zb(vcs["VCS 5584"], 0.03), [0.02, 0.29, 0.25, 0.25], draw_zoom, "VCS 5584"))
    if "VCS 5071" in vcs:
        zooms.append((zb(vcs["VCS 5071"], 0.02), [0.38, 0.04, 0.30, 0.22], draw_zoom, "VCS 5071"))
    furniture(ax, key, handles, prov.union_all(), "map-b1", zooms)
    ax.set_title("Mangrove extent in Cambodia's four coastal provinces, 2025", fontsize=11, fontweight="bold")
    fig.text(0.01, 0.012, "Sources: Global Mangrove Watch v4.1.12 (CC BY 4.0); geoBoundaries KHM ADM1; Natural Earth "
             "v5.1.1 (public domain); project outlines from Verra registry documents.\nVCS 1748 (inland forest) not shown. "
             "WGS 84 (EPSG:4326); scale bar true at map centre latitude. Boundaries are not an official delimitation.",
             fontsize=5.5)
    fig.tight_layout(rect=(0, 0.035, 1, 1))
    fig.savefig(OUT / "map-b1-coastal-mangrove-2025.png")
    plt.close(fig)

    # Map 2: Preah Sihanouk, stable / loss / gain 2010-2025, with locator inset
    ps = [k for k in masks if "Sihanouk" in k][0]
    ins = masks[ps]
    cls = np.zeros(shape, dtype=np.uint8)
    cls[ext[2010] & ext[2025] & ins] = 1
    cls[ext[2010] & ~ext[2025] & ins] = 2
    cls[~ext[2010] & ext[2025] & ins] = 3
    fig, ax = plt.subplots(figsize=(7.5, 6.8), dpi=220)
    pb = prov[prov[name_col] == ps].total_bounds
    rr, cc = np.nonzero(cls)
    xs = transform.c + cc * transform.a
    ys = transform.f + rr * transform.e
    base(ax, (xs.min() - 0.15, xs.max() + 0.30), (ys.min() - 0.22, ys.max() + 0.10))
    prov[prov[name_col] == ps].plot(ax=ax, facecolor=LAND, edgecolor="#555555", linewidth=0.8)
    # change classes: green stable, magenta loss, gold gain (not red/green alone)
    ax.imshow(np.ma.masked_equal(cls, 0), extent=extent_all, interpolation="nearest", zorder=3,
              cmap=ListedColormap(["#2E7D32", "#C2185B", "#F9A825"]), vmin=1, vmax=3)
    ax.text(103.66, 10.70, "Preah Sihanouk", fontsize=9, fontweight="bold", ha="center", color="#333333", zorder=5)
    ax.text(103.47, 10.50, "Gulf of Thailand", fontsize=8, color="#5A7FA0", style="italic", ha="center", zorder=5)
    key = [("stable", (cls == 1, extent_all)), ("loss", (cls == 2, extent_all)), ("gain", (cls == 3, extent_all))]
    handles = [Patch(color="#2E7D32", label="Mangrove in 2010 and 2025"),
               Patch(color="#C2185B", label="Lost since 2010"),
               Patch(color="#F9A825", label="Gained since 2010")]
    furniture(ax, key, handles, prov[prov[name_col] == ps].union_all(), "map-b2", inset_loc="upper left")
    ax.set_title("Preah Sihanouk: mangrove change, 2010 to 2025", fontsize=11, fontweight="bold")
    fig.text(0.01, 0.012, "Source: Global Mangrove Watch v4.1.12 (CC BY 4.0); geoBoundaries KHM ADM1; Natural Earth v5.1.1. "
             "Change at single pixels (~30 m) may be classification noise.\nWGS 84 (EPSG:4326); scale bar true at map "
             "centre latitude.", fontsize=5.5)
    fig.tight_layout(rect=(0, 0.035, 1, 1))
    fig.savefig(OUT / "map-b2-preah-sihanouk-change-2010-2025.png")
    plt.close(fig)

    import json
    (OUT.parent.parent / "intermediate").mkdir(exist_ok=True)
    print(json.dumps(reports, indent=1))

    # Chart: mangrove area 2010 and 2025 by province, with net change labels
    fig, ax = plt.subplots(figsize=(7, 3.5), dpi=200)
    d = df[df.province != "Four coastal provinces"]
    x = np.arange(len(d))
    ax.bar(x - 0.2, d["mangrove_2010_ha"], width=0.4, label="2010", color="#6DB6E0")
    ax.bar(x + 0.2, d["mangrove_2025_ha"], width=0.4, label="2025", color="#1A3560")
    for xi, (v, pct) in enumerate(zip(d["mangrove_2025_ha"], d["net_2010_2025_pct"])):
        lab = f"{pct:+.0f}%" + ("*" if d.province.iloc[xi] == "Kampot" else "")
        ax.annotate(lab, (xi + 0.2, v), xytext=(0, 3), textcoords="offset points",
                    ha="center", fontsize=8, fontweight="bold",
                    color="#C62828" if pct < 0 else "#2E7D32")
    ax.set_xticks(x, d.province, fontsize=8)
    ax.set_ylabel("Mapped mangrove (ha)", fontsize=8)
    ax.yaxis.set_major_formatter(matplotlib.ticker.FuncFormatter(lambda v, _: f"{v:,.0f}"))
    ax.legend(fontsize=7, frameon=False)
    ax.spines[["top", "right"]].set_visible(False)
    ax.set_title("Mangrove area by coastal province, 2010 and 2025, with net change", fontsize=10)
    fig.text(0.01, 0.045, "* Kampot's small gain may reflect differences in satellite imagery and mapping method "
             "between 2010 and 2025, not new mangrove.", fontsize=6)
    fig.text(0.01, 0.01, "Source: Global Mangrove Watch v4.1.12 (CC BY 4.0); geoBoundaries ADM1.", fontsize=6)
    fig.tight_layout(rect=(0, 0.05, 1, 1))
    fig.savefig(OUT / "figure-b3-mangrove-area-by-province.png")
    plt.close(fig)


if __name__ == "__main__":
    main()
