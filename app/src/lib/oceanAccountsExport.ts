import {
  formatAccountCell,
  type OceanAccountsSnapshot
} from "./oceanAccounts";

export const MANGROVE_EXPORT_PLACES = [
  "Coastal four",
  "Koh Kong",
  "Preah Sihanouk",
  "Kampot",
  "Kep"
] as const;

export type MangroveExportPlace = (typeof MANGROVE_EXPORT_PLACES)[number];

type Cell = string | number | boolean | null;

/** SEEA EA extent-account columns. Stock values are the measured snapshot hectares. */
export const SEEA_EXTENT_COLUMNS = [
  "place",
  "ecosystem_type",
  "ecosystem_name",
  "opening_year",
  "closing_year",
  "opening_stock",
  "additions",
  "reductions",
  "closing_stock",
  "net_change",
  "unit",
  "change_basis",
  "crs",
  "quality_flag",
  "status"
] as const;

const ROUNDING_RULE =
  "On screen, hectares are rounded independently to the nearest whole hectare. Halves round away from zero. A value that rounds to zero is 0. This CSV keeps the measured snapshot hectares in the SEEA stock columns. Missing stays ..";

function snapshotHectares(value: Cell): string {
  if (value === null || value === undefined || value === "" || value === "..") return "..";
  return formatAccountCell(value);
}

function csvCell(value: string): string {
  if (/[",\n\r]/.test(value)) return `"${value.replaceAll('"', '""')}"`;
  return value;
}

function csvRow(values: string[]): string {
  return values.map(csvCell).join(",");
}

function placeSlug(place: MangroveExportPlace): string {
  return place.toLowerCase().replaceAll(" ", "-");
}

function clipText(place: MangroveExportPlace): string {
  if (place === "Coastal four") {
    return "GMW v4.1.12 Cambodia (KHM) polygons clipped to L20 coastal-four provinces, then area summed on EPSG:6933";
  }
  return `Same L20 coastal-four clip, split to ${place} by L20 shapeISO / shapeID, area summed on EPSG:6933`;
}

function extentRow(
  snapshot: OceanAccountsSnapshot,
  place: string,
  account: {
    opening_year: string | number;
    closing_year: string | number;
    opening_ha: Cell;
    additions_ha: Cell;
    reductions_ha: Cell;
    closing_ha: Cell;
    net_change_ha: Cell;
    quality_flag: Cell;
    status: string;
    crs: string;
  } | null
): string[] {
  return [
    place,
    snapshot.ecosystem.get,
    snapshot.ecosystem.name,
    account ? String(account.opening_year) : "..",
    account ? String(account.closing_year) : "..",
    snapshotHectares(account?.opening_ha ?? ".."),
    snapshotHectares(account?.additions_ha ?? ".."),
    snapshotHectares(account?.reductions_ha ?? ".."),
    snapshotHectares(account?.closing_ha ?? ".."),
    snapshotHectares(account?.net_change_ha ?? ".."),
    "ha",
    snapshot.change_basis,
    account?.crs ?? snapshot.accounts_crs,
    formatAccountCell(account?.quality_flag ?? ".."),
    account?.status ?? snapshot.status
  ];
}

export function mangroveExportFilename(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace
): string {
  return `mangrove-extent-account-${placeSlug(place)}-${snapshot.snapshot_id}.csv`;
}

/** SEEA extent account for the selected place, then the audit trail. */
export function buildMangroveAccountCsv(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace,
  snapshotSha256: string,
  generatedAt: string
): string {
  const extent = snapshot.extent[0] ?? null;
  const province =
    place === "Coastal four"
      ? null
      : snapshot.province_extent.find((row) => row.province === place) ?? null;
  const provinceRows =
    place === "Coastal four"
      ? snapshot.province_extent
      : snapshot.province_extent.filter((row) => row.province === place);

  const l20 = snapshot.measure?.source_files?.l20;
  const gmw1996 = snapshot.measure?.source_files?.gmw_1996;
  const gmw2025 = snapshot.measure?.source_files?.gmw_2025;

  const lines = [csvRow([...SEEA_EXTENT_COLUMNS])];
  if (place === "Coastal four") {
    lines.push(csvRow(extentRow(snapshot, place, extent)));
  }
  for (const row of provinceRows) {
    lines.push(csvRow(extentRow(snapshot, row.province, row)));
  }
  if (place !== "Coastal four" && provinceRows.length === 0) {
    lines.push(csvRow(extentRow(snapshot, place, province)));
  }

  const audit: Array<[string, string]> = [
    ["export", "SEEA EA mangrove extent account"],
    ["table", "seea_extent_account"],
    ["selected_place", place],
    ["province_disaggregation", place === "Coastal four" ? "all coastal-four provinces" : place],
    ["status", snapshot.status],
    ["official", snapshot.official ? "true" : "false"],
    ["public_ready", snapshot.public_ready ? "true" : "false"],
    ["accounts_clearance", snapshot.accounts_clearance],
    ["source_product", snapshot.source_product.name],
    ["source_doi", snapshot.source_product.doi],
    ["source_licence", snapshot.source_product.licence],
    ["source_citation", snapshot.source_product.citation],
    ["boundary", snapshot.boundary.name],
    ["boundary_licence", snapshot.boundary.licence],
    ["boundary_citation", snapshot.boundary.citation],
    ["clip", clipText(place)],
    ["crs", snapshot.accounts_crs],
    ["series_years", `${snapshot.source_product.series_start}-${snapshot.source_product.series_end}`],
    ["opening_year", String(snapshot.source_product.opening_year)],
    ["closing_year", String(snapshot.source_product.closing_year)],
    ["additional_year", String(snapshot.source_product.additional_year)],
    ["change_basis", snapshot.change_basis],
    ["rounding_rule", ROUNDING_RULE],
    ["missing_value", ".."],
    ["snapshot_id", snapshot.snapshot_id],
    ["snapshot_built", snapshot.built],
    ["snapshot_sha256", snapshotSha256],
    ["generated_at", generatedAt],
    ["l20_path", l20?.path ?? ".."],
    ["l20_sha256", l20?.sha256 ?? ".."],
    ["gmw_1996_file", gmw1996?.file ?? ".."],
    ["gmw_1996_sha256", gmw1996?.sha256 ?? ".."],
    ["gmw_2025_file", gmw2025?.file ?? ".."],
    ["gmw_2025_sha256", gmw2025?.sha256 ?? ".."],
    [
      "note",
      "Draft / UNVERIFIED map area, not an official statistic. Stock columns copy the snapshot. Additions and reductions stay .. because change_basis is net_only."
    ]
  ];

  lines.push("");
  lines.push(csvRow(["audit_field", "audit_value"]));
  for (const [field, value] of audit) lines.push(csvRow([field, value]));
  return `${lines.join("\n")}\n`;
}
