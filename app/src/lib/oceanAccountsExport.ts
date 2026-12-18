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

/** Accounting bot net-only SEEA extent header. Place is appended so it does not replace these columns. */
export const SEEA_NET_ONLY_COLUMNS = [
  "ecosystem_type",
  "iucn_get_code",
  "unit",
  "opening",
  "additions",
  "reductions",
  "net_change",
  "closing",
  "change_basis",
  "product_run",
  "flag"
] as const;

export const SEEA_EXPORT_COLUMNS = [...SEEA_NET_ONLY_COLUMNS, "place"] as const;

const ROUNDING_RULE =
  "On screen, hectares are rounded independently to the nearest whole hectare. Halves round away from zero. A value that rounds to zero is 0. This CSV keeps the measured snapshot hectares. Missing stays ..";

type AccountRow = {
  opening_ha: Cell;
  additions_ha: Cell;
  reductions_ha: Cell;
  closing_ha: Cell;
  net_change_ha: Cell;
  quality_flag: Cell;
};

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

function clipText(place: string): string {
  if (place === "Coastal four") {
    return "GMW v4.1.12 Cambodia (KHM) polygons clipped to L20 coastal-four provinces, then area summed on EPSG:6933";
  }
  return `Same L20 coastal-four clip, split to ${place} by L20 shapeISO / shapeID, area summed on EPSG:6933`;
}

function selectedRows(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace
): Array<{ place: string; account: AccountRow | null }> {
  if (place === "Coastal four") {
    return [
      { place, account: snapshot.extent[0] ?? null },
      ...snapshot.province_extent.map((row) => ({ place: row.province, account: row }))
    ];
  }
  const province = snapshot.province_extent.find((row) => row.province === place) ?? null;
  return [{ place, account: province }];
}

function extentCsvRow(snapshot: OceanAccountsSnapshot, place: string, account: AccountRow | null): string[] {
  return [
    snapshot.ecosystem.name,
    snapshot.ecosystem.get,
    "ha",
    snapshotHectares(account?.opening_ha ?? ".."),
    snapshotHectares(account?.additions_ha ?? ".."),
    snapshotHectares(account?.reductions_ha ?? ".."),
    snapshotHectares(account?.net_change_ha ?? ".."),
    snapshotHectares(account?.closing_ha ?? ".."),
    snapshot.change_basis,
    snapshot.snapshot_id,
    formatAccountCell(account?.quality_flag ?? ".."),
    place
  ];
}

export function mangroveExportFilename(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace
): string {
  return `mangrove-extent-account-${placeSlug(place)}-${snapshot.snapshot_id}.zip`;
}

export function buildMangroveAccountCsv(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace
): string {
  const lines = [csvRow([...SEEA_EXPORT_COLUMNS])];
  for (const row of selectedRows(snapshot, place)) {
    lines.push(csvRow(extentCsvRow(snapshot, row.place, row.account)));
  }
  return `${lines.join("\n")}\n`;
}

function auditFields(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace,
  snapshotSha256: string,
  generatedAt: string
): Array<[string, string]> {
  const l20 = snapshot.measure?.source_files?.l20;
  const gmw1996 = snapshot.measure?.source_files?.gmw_1996;
  const gmw2025 = snapshot.measure?.source_files?.gmw_2025;
  return [
    ["export", "Net-only SEEA EA mangrove extent account"],
    ["table", "seea_extent_account"],
    ["header", SEEA_EXPORT_COLUMNS.join(",")],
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
    ["product_run", snapshot.snapshot_id],
    ["snapshot_built", snapshot.built],
    ["snapshot_sha256", snapshotSha256],
    ["generated_at", generatedAt],
    ["l20_path", l20?.path ?? ".."],
    ["l20_sha256", l20?.sha256 ?? ".."],
    ["gmw_1996_file", gmw1996?.file ?? ".."],
    ["gmw_1996_sha256", gmw1996?.sha256 ?? ".."],
    ["gmw_2025_file", gmw2025?.file ?? ".."],
    ["gmw_2025_sha256", gmw2025?.sha256 ?? ".."]
  ];
}

export function buildMangroveAccountNotes(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace,
  snapshotSha256: string,
  generatedAt: string
): string {
  const rows = selectedRows(snapshot, place);
  const l20 = snapshot.measure?.source_files?.l20;
  const lines = [
    "# seea_extent_account notes",
    "",
    "Draft / UNVERIFIED map area. Not an official statistic. Accounts `public_ready` is false.",
    "",
    "## Completeness and reading net change",
    "",
    "This account is net-only (`change_basis=net_only`). Additions, reductions, and managed or unmanaged attribution were not measured, because a transition matrix was not compiled from the locked GMW product. Those fields stay `..`.",
    "",
    "Net change is the measured stock difference copied from the snapshot. Offsetting gains and losses are hidden. Classification error is not separated from real change. This export does not recompute opening, net change, or closing.",
    "",
    `Opening year ${snapshot.source_product.opening_year}. Closing year ${snapshot.source_product.closing_year}. The annual series ${snapshot.source_product.series_start}-${snapshot.source_product.series_end} and the ${snapshot.source_product.additional_year} extent year are not rows in this extent account.`,
    "",
    "## Source, coverage and limits per row",
    ""
  ];

  for (const row of rows) {
    const account = row.account;
    lines.push(`### ${row.place}`);
    lines.push("");
    lines.push(
      `- Source: ${snapshot.source_product.name}; version GMW v4.1.12; licence ${snapshot.source_product.licence}; URL https://doi.org/${snapshot.source_product.doi}.`
    );
    lines.push(`- Product run: ${snapshot.snapshot_id}.`);
    lines.push(
      `- Boundary: ${snapshot.boundary.name}; licence ${snapshot.boundary.licence}; path ${l20?.path ?? ".."}; sha256 ${l20?.sha256 ?? ".."}.`
    );
    lines.push(`- Clip: ${clipText(row.place)}. Area CRS ${snapshot.accounts_crs}.`);
    lines.push(
      `- Years observed for this account: opening ${snapshot.source_product.opening_year}, closing ${snapshot.source_product.closing_year}.`
    );
    lines.push(
      `- Opening ${snapshotHectares(account?.opening_ha ?? "..")} ha; closing ${snapshotHectares(account?.closing_ha ?? "..")} ha; net change ${snapshotHectares(account?.net_change_ha ?? "..")} ha. Status ${snapshot.status}. Flag ${formatAccountCell(account?.quality_flag ?? "..")}.`
    );
    lines.push(
      "- Additions `..`: gross additions were not measured. Reductions `..`: gross reductions were not measured."
    );
    lines.push(
      "- Limit: uncorrected GMW map area. The published national 0.9775 accuracy correction is not applied, because those corrected figures are national and are not this coastal clip."
    );
    lines.push(
      "- Comparator: no comparator percentage gap was measured for this coastal-four or province clip."
    );
    if (row.place !== "Coastal four") {
      lines.push("- Coverage: province row is a split of the same L20 clip. Do not add it again to the coastal-four row.");
    } else {
      lines.push("- Coverage: coastal-four row is the ecosystem accounting area total for this clip.");
    }
    lines.push("");
  }

  lines.push("## Partial coverage");
  lines.push("");
  lines.push(
    "1996 sits in the GMW pre-2000 window, where Landsat coverage is sparse and the producers infilled from nearest years. Treat the opening stock as less reliable than 2025."
  );
  lines.push("");
  lines.push(
    "GMW v4.1.12 publishes a global map accuracy that varies locally in time and geography. That assessment is not a hectare error for this clip, so no error bar is attached."
  );
  lines.push("");
  lines.push("Reef complex extent is outside this mangrove account.");
  lines.push("");
  lines.push("## Next step");
  lines.push("");
  lines.push(
    "Gross additions and reductions stay unmeasured until a transition matrix is compiled from the locked product. This export does not compute them."
  );
  lines.push("");
  lines.push("## Audit trail");
  lines.push("");
  for (const [field, value] of auditFields(snapshot, place, snapshotSha256, generatedAt)) {
    lines.push(`- ${field}: ${value}`);
  }
  lines.push("");
  return lines.join("\n");
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i += 1) {
    let value = i;
    for (let bit = 0; bit < 8; bit += 1) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1;
    }
    table[i] = value >>> 0;
  }
  return table;
})();

function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff;
  for (const byte of bytes) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}

function u16(value: number): Uint8Array {
  return Uint8Array.of(value & 0xff, (value >>> 8) & 0xff);
}

function u32(value: number): Uint8Array {
  return Uint8Array.of(value & 0xff, (value >>> 8) & 0xff, (value >>> 16) & 0xff, (value >>> 24) & 0xff);
}

function concat(parts: Uint8Array[]): Uint8Array {
  const size = parts.reduce((sum, part) => sum + part.length, 0);
  const out = new Uint8Array(size);
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Uncompressed zip of the SEEA table and its notes. */
export function buildMangroveAccountPackage(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace,
  snapshotSha256: string,
  generatedAt: string
): Blob {
  const encoder = new TextEncoder();
  const files = [
    { name: "seea_extent_account.csv", data: encoder.encode(buildMangroveAccountCsv(snapshot, place)) },
    {
      name: "seea_extent_account_notes.md",
      data: encoder.encode(buildMangroveAccountNotes(snapshot, place, snapshotSha256, generatedAt))
    }
  ];
  const locals: Uint8Array[] = [];
  const centrals: Uint8Array[] = [];
  let offset = 0;
  for (const file of files) {
    const name = encoder.encode(file.name);
    const crc = crc32(file.data);
    const local = concat([
      u32(0x04034b50),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(file.data.length),
      u32(file.data.length),
      u16(name.length),
      u16(0),
      name,
      file.data
    ]);
    const central = concat([
      u32(0x02014b50),
      u16(20),
      u16(20),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(crc),
      u32(file.data.length),
      u32(file.data.length),
      u16(name.length),
      u16(0),
      u16(0),
      u16(0),
      u16(0),
      u32(0),
      u32(offset),
      name
    ]);
    locals.push(local);
    centrals.push(central);
    offset += local.length;
  }
  const centralDir = concat(centrals);
  const end = concat([
    u32(0x06054b50),
    u16(0),
    u16(0),
    u16(files.length),
    u16(files.length),
    u32(centralDir.length),
    u32(offset),
    u16(0)
  ]);
  return new Blob([concat([...locals, centralDir, end])], { type: "application/zip" });
}
