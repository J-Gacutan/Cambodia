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

const ROUNDING_RULE =
  "Displayed hectares are rounded independently to the nearest whole hectare. Halves round away from zero. A value that rounds to zero is 0. Snapshot hectares keep the measured map area. Missing stays ..";

/** Same rounding as the accounts page, without thousands separators. */
export function displayedHectares(value: Cell): string {
  if (value === null || value === undefined || value === "" || value === "..") return "..";
  if (typeof value === "boolean") return formatAccountCell(value);
  const ha = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(ha)) return formatAccountCell(value);
  const rounded = Math.sign(ha) * Math.round(Math.abs(ha));
  if (rounded === 0) return "0";
  return String(rounded);
}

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

export function mangroveExportFilename(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace
): string {
  return `mangrove-extent-account-${placeSlug(place)}-${snapshot.snapshot_id}.csv`;
}

/** CSV of the mangrove extent account currently selected on the page, plus an audit trail. */
export function buildMangroveAccountCsv(
  snapshot: OceanAccountsSnapshot,
  place: MangroveExportPlace,
  snapshotSha256: string,
  generatedAt: string
): string {
  const extent = snapshot.extent[0];
  const province =
    place === "Coastal four"
      ? null
      : snapshot.province_extent.find((row) => row.province === place) ?? null;
  const provinceRows =
    place === "Coastal four"
      ? snapshot.province_extent
      : snapshot.province_extent.filter((row) => row.province === place);
  const series =
    place === "Coastal four"
      ? snapshot.timeseries
      : snapshot.province_timeseries.filter((row) => row.province === place);
  const year2015 = snapshot.additional_extent_years[0];
  const province2015 =
    place === "Coastal four"
      ? null
      : snapshot.province_timeseries.find(
          (row) => row.province === place && String(row.year) === "2015"
        ) ?? null;

  const l20 = snapshot.measure?.source_files?.l20;
  const gmw1996 = snapshot.measure?.source_files?.gmw_1996;
  const gmw2025 = snapshot.measure?.source_files?.gmw_2025;

  const audit: Array<[string, string]> = [
    ["export", "Displayed mangrove extent account"],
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
      "Draft / UNVERIFIED map area, not an official statistic. Hectares are copied from the snapshot. Displayed columns use the page rounding rule."
    ]
  ];

  const lines = [csvRow(["audit_field", "audit_value"])];
  for (const [field, value] of audit) lines.push(csvRow([field, value]));
  lines.push("");

  lines.push(
    csvRow([
      "record",
      "place",
      "ecosystem",
      "opening_year",
      "opening_displayed_ha",
      "opening_snapshot_ha",
      "additions_ha",
      "reductions_ha",
      "closing_year",
      "closing_displayed_ha",
      "closing_snapshot_ha",
      "net_change_displayed_ha",
      "net_change_snapshot_ha",
      "change_basis",
      "crs",
      "quality_flag",
      "status"
    ])
  );

  const account = place === "Coastal four" ? extent : province;
  lines.push(
    csvRow([
      "extent_account",
      place,
      snapshot.ecosystem.name,
      account ? String(account.opening_year) : "..",
      displayedHectares(account?.opening_ha ?? ".."),
      snapshotHectares(account?.opening_ha ?? ".."),
      snapshotHectares(account?.additions_ha ?? ".."),
      snapshotHectares(account?.reductions_ha ?? ".."),
      account ? String(account.closing_year) : "..",
      displayedHectares(account?.closing_ha ?? ".."),
      snapshotHectares(account?.closing_ha ?? ".."),
      displayedHectares(account?.net_change_ha ?? ".."),
      snapshotHectares(account?.net_change_ha ?? ".."),
      snapshot.change_basis,
      snapshot.accounts_crs,
      formatAccountCell(account?.quality_flag ?? ".."),
      account?.status ?? snapshot.status
    ])
  );
  lines.push("");

  lines.push(
    csvRow([
      "record",
      "province",
      "opening_displayed_ha",
      "opening_snapshot_ha",
      "additions_ha",
      "reductions_ha",
      "closing_displayed_ha",
      "closing_snapshot_ha",
      "net_change_displayed_ha",
      "net_change_snapshot_ha",
      "crs",
      "status"
    ])
  );
  for (const row of provinceRows) {
    lines.push(
      csvRow([
        "province_extent",
        row.province,
        displayedHectares(row.opening_ha),
        snapshotHectares(row.opening_ha),
        snapshotHectares(row.additions_ha),
        snapshotHectares(row.reductions_ha),
        displayedHectares(row.closing_ha),
        snapshotHectares(row.closing_ha),
        displayedHectares(row.net_change_ha),
        snapshotHectares(row.net_change_ha),
        row.crs,
        row.status
      ])
    );
  }
  lines.push("");

  lines.push(
    csvRow([
      "record",
      "year",
      "place",
      "displayed_ha",
      "snapshot_ha",
      "crs",
      "status"
    ])
  );
  if (year2015) {
    const snapshotHa =
      place === "Coastal four" ? year2015.extent_ha : province2015?.extent_ha ?? "..";
    lines.push(
      csvRow([
        "extent_2015",
        "2015",
        place,
        displayedHectares(snapshotHa),
        snapshotHectares(snapshotHa),
        year2015.crs,
        year2015.status
      ])
    );
    if (place === "Coastal four") {
      const province2015Columns: Array<[string, typeof year2015.koh_kong_ha]> = [
        ["Koh Kong", year2015.koh_kong_ha],
        ["Preah Sihanouk", year2015.preah_sihanouk_ha],
        ["Kampot", year2015.kampot_ha],
        ["Kep", year2015.kep_ha]
      ];
      for (const [provinceName, ha] of province2015Columns) {
        lines.push(
          csvRow([
            "extent_2015",
            "2015",
            provinceName,
            displayedHectares(ha),
            snapshotHectares(ha),
            year2015.crs,
            year2015.status
          ])
        );
      }
    }
  }
  lines.push("");

  const annualHeader = [
    "record",
    "year",
    "place",
    "extent_displayed_ha",
    "extent_snapshot_ha",
    "net_change_displayed_ha",
    "net_change_snapshot_ha",
    "pre2000_infilled",
    "crs",
    "quality_flag",
    "status"
  ];
  if (place === "Coastal four") {
    annualHeader.push(
      "koh_kong_displayed_ha",
      "koh_kong_snapshot_ha",
      "preah_sihanouk_displayed_ha",
      "preah_sihanouk_snapshot_ha",
      "kampot_displayed_ha",
      "kampot_snapshot_ha",
      "kep_displayed_ha",
      "kep_snapshot_ha"
    );
  }
  lines.push(csvRow(annualHeader));
  for (const row of series) {
    const coastal = snapshot.timeseries.find((item) => String(item.year) === String(row.year));
    const annual = [
      "annual_extent",
      String(row.year),
      place,
      displayedHectares(row.extent_ha),
      snapshotHectares(row.extent_ha),
      displayedHectares(row.net_change_from_previous_ha),
      snapshotHectares(row.net_change_from_previous_ha),
      coastal ? String(coastal.pre2000_infilled) : "..",
      row.crs,
      formatAccountCell(row.quality_flag),
      row.status
    ];
    if (place === "Coastal four" && coastal) {
      annual.push(
        displayedHectares(coastal.koh_kong_ha),
        snapshotHectares(coastal.koh_kong_ha),
        displayedHectares(coastal.preah_sihanouk_ha),
        snapshotHectares(coastal.preah_sihanouk_ha),
        displayedHectares(coastal.kampot_ha),
        snapshotHectares(coastal.kampot_ha),
        displayedHectares(coastal.kep_ha),
        snapshotHectares(coastal.kep_ha)
      );
    }
    lines.push(csvRow(annual));
  }

  return `${lines.join("\n")}\n`;
}
