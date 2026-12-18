import { z } from "zod";

/** Static Ocean Accounts snapshot — outside the open-cleared contract pin. */
export const oceanAccountsUrl = (path: string) =>
  `${import.meta.env.BASE_URL}ocean-accounts/${path}`;

const cell = z.union([z.string(), z.number(), z.boolean(), z.null()]);

const extentRowSchema = z.object({
  eaa_id: z.string(),
  eaa_name: z.string(),
  ecosystem_get: z.string(),
  ecosystem_name: z.string(),
  opening_year: z.union([z.number(), z.string()]),
  closing_year: z.union([z.number(), z.string()]),
  opening_ha: cell,
  additions_ha: cell,
  reductions_ha: cell,
  closing_ha: cell,
  net_change_ha: cell,
  change_basis: z.string(),
  unit: z.string(),
  crs: z.string(),
  source_product: z.string(),
  quality_flag: cell,
  status: z.string(),
  official: z.union([z.boolean(), z.string()])
});

const provinceRowSchema = z.object({
  eaa_id: z.string(),
  province: z.string(),
  shapeISO: cell,
  shapeID: cell,
  ecosystem_get: z.string(),
  opening_year: z.union([z.number(), z.string()]),
  closing_year: z.union([z.number(), z.string()]),
  opening_ha: cell,
  additions_ha: cell,
  reductions_ha: cell,
  closing_ha: cell,
  net_change_ha: cell,
  change_basis: z.string(),
  unit: z.string(),
  crs: z.string(),
  quality_flag: cell,
  status: z.string()
});

const gapRowSchema = z.object({
  account: z.string(),
  row: z.string(),
  value: cell,
  reason: z.string()
});

export const oceanAccountsSnapshotSchema = z.object({
  snapshot_id: z.string(),
  built: z.string(),
  status: z.string(),
  official: z.boolean(),
  public_ready: z.boolean(),
  accounts_clearance: z.string(),
  not_in_open_cleared_pin: z.boolean(),
  separate_from_screen: z.boolean(),
  screen_area_crs: z.string(),
  accounts_crs: z.string(),
  eaa: z.object({
    id: z.string(),
    name: z.string(),
    provinces: z.array(z.string()),
    eaa_ha_6933: z.number().nullable()
  }),
  ecosystem: z.object({
    get: z.string(),
    name: z.string()
  }),
  source_product: z.object({
    name: z.string(),
    doi: z.string(),
    licence: z.string(),
    citation: z.string(),
    opening_year: z.number(),
    closing_year: z.number(),
    series_start: z.number(),
    series_end: z.number(),
    additional_year: z.number(),
    note: z.string()
  }),
  boundary: z.object({
    name: z.string(),
    licence: z.string(),
    citation: z.string()
  }),
  change_basis: z.string(),
  measured: z.boolean(),
  extent: z.array(extentRowSchema),
  province_extent: z.array(provinceRowSchema),
  timeseries: z.array(
    z.object({
      eaa_id: z.string(),
      ecosystem_get: z.string(),
      year: z.union([z.number(), z.string()]),
      extent_ha: cell,
      net_change_from_previous_ha: cell,
      koh_kong_ha: cell,
      preah_sihanouk_ha: cell,
      kampot_ha: cell,
      kep_ha: cell,
      change_basis: z.string(),
      unit: z.string(),
      crs: z.string(),
      quality_flag: cell,
      pre2000_infilled: z.union([z.boolean(), z.string()]),
      status: z.string()
    })
  ),
  additional_extent_years: z.array(
    z.object({
      eaa_id: z.string(),
      ecosystem_get: z.string(),
      year: z.union([z.number(), z.string()]),
      extent_ha: cell,
      koh_kong_ha: cell,
      preah_sihanouk_ha: cell,
      kampot_ha: cell,
      kep_ha: cell,
      unit: z.string(),
      crs: z.string(),
      quality_flag: cell,
      source: z.string(),
      reason: z.string(),
      status: z.string()
    })
  ),
  province_timeseries: z.array(
    z.object({
      eaa_id: z.string(),
      province: z.string(),
      shapeISO: cell,
      year: z.union([z.number(), z.string()]),
      extent_ha: cell,
      net_change_from_previous_ha: cell,
      unit: z.string(),
      crs: z.string(),
      quality_flag: cell,
      status: z.string()
    })
  ),
  gaps: z.array(gapRowSchema),
  refused_numbers: z.array(
    z.object({
      item: z.string(),
      reason: z.string()
    })
  ),
  screen_truth: z.string(),
  sdf: z.string(),
  accounting_bot: z.string(),
  measure: z
    .object({
      source_files: z
        .object({
          l20: z.object({ path: z.string(), sha256: z.string() }).optional(),
          gmw_1996: z
            .object({ file: z.string(), sha256: z.string(), zenodo: z.string() })
            .optional(),
          gmw_2025: z
            .object({ file: z.string(), sha256: z.string(), zenodo: z.string() })
            .optional()
        })
        .optional()
    })
    .optional(),
  downloads: z.object({
    extent_csv: z.string(),
    province_csv: z.string(),
    timeseries_csv: z.string(),
    province_timeseries_csv: z.string(),
    additional_year_csv: z.string(),
    gaps_csv: z.string(),
    notes: z.string()
  })
});

export type OceanAccountsSnapshot = z.infer<typeof oceanAccountsSnapshotSchema>;

export async function loadOceanAccountsSnapshot(): Promise<OceanAccountsSnapshot> {
  const loaded = await loadOceanAccountsSnapshotWithHash();
  return loaded.snapshot;
}

/** Load the snapshot and hash the exact bytes served to this page. */
export async function loadOceanAccountsSnapshotWithHash(): Promise<{
  snapshot: OceanAccountsSnapshot;
  snapshotSha256: string;
}> {
  const res = await fetch(oceanAccountsUrl("snapshot.json"));
  if (!res.ok) {
    throw new Error(`Ocean Accounts snapshot missing (${res.status})`);
  }
  const bytes = await res.arrayBuffer();
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const snapshotSha256 = [...new Uint8Array(digest)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
  const raw: unknown = JSON.parse(new TextDecoder().decode(bytes));
  return { snapshot: oceanAccountsSnapshotSchema.parse(raw), snapshotSha256 };
}

export async function loadOceanAccountsNotes(): Promise<string> {
  const res = await fetch(oceanAccountsUrl("seea_extent_account_notes.md"));
  if (!res.ok) {
    throw new Error(`Ocean Accounts notes missing (${res.status})`);
  }
  return res.text();
}

/** Display a SEEA cell. Missing stays `..`; never coerce to 0. */
export function formatAccountCell(value: string | number | boolean | null): string {
  if (value === null || value === undefined || value === "") return "..";
  if (typeof value === "boolean") return value ? "true" : "false";
  return String(value);
}

/**
 * On-screen hectares only. Snapshot files keep the measured map area.
 * Nearest whole hectare; halves round away from zero. Missing stays `..`.
 */
export function formatHectares(value: string | number | boolean | null): string {
  if (value === null || value === undefined || value === "" || value === "..") return "..";
  if (typeof value === "boolean") return formatAccountCell(value);
  const ha = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(ha)) return formatAccountCell(value);
  const rounded = Math.sign(ha) * Math.round(Math.abs(ha));
  if (rounded === 0) return "0";
  return rounded.toLocaleString("en-AU", { maximumFractionDigits: 0 });
}
