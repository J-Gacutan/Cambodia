import {
  Alert,
  Banner,
  Button,
  Label,
  PageSection,
  Spinner,
  Switch,
  Title
} from "@patternfly/react-core";
import { useEffect, useState } from "react";
import {
  formatAccountCell,
  loadOceanAccountsNotes,
  loadOceanAccountsSnapshot,
  oceanAccountsUrl,
  type OceanAccountsSnapshot
} from "../lib/oceanAccounts";
import { AccountsChart } from "./AccountsChart";

function cell(value: string | number | boolean | null) {
  return formatAccountCell(value);
}

/** Separate Ocean Accounts surface. Not a GO/CAUTION restoration screen. */
export default function AccountsPage() {
  const [snapshot, setSnapshot] = useState<OceanAccountsSnapshot | null>(null);
  const [notes, setNotes] = useState<string>("");
  const [error, setError] = useState<string | null>(null);
  const [showSeriesTable, setShowSeriesTable] = useState(true);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadOceanAccountsSnapshot(), loadOceanAccountsNotes()])
      .then(([data, noteText]) => {
        if (cancelled) return;
        setSnapshot(data);
        setNotes(noteText);
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) {
    return (
      <PageSection className="khm-accounts">
        <Alert variant="danger" title="Ocean Accounts snapshot could not be loaded">
          {error}
        </Alert>
      </PageSection>
    );
  }

  if (!snapshot) {
    return (
      <PageSection className="khm-accounts">
        <Spinner aria-label="Loading Ocean Accounts snapshot" />
      </PageSection>
    );
  }

  const extent = snapshot.extent[0];

  return (
    <PageSection className="khm-accounts">
      <p className="khm-accounts-kicker">Separate product</p>
      <Title headingLevel="h1">Ocean Accounts</Title>
      <p className="khm-accounts-method">
        This page is the Cambodia Ocean Accounts snapshot. It is not a Frame, Locate, Means, Read,
        or Act step.{" "}
        <a href="#home">Open the restoration screen</a>
        {" · "}
        <a href="#about">About</a>
        {" · "}
        <a href="#licence">Licence</a>.
      </p>
      <div className="khm-accounts-badges">
        <Label color="orange">Draft / UNVERIFIED</Label>
        <Label color="grey">Not an official statistic</Label>
        <Label color={snapshot.public_ready ? "blue" : "orange"}>
          {snapshot.public_ready ? "Accounts cleared" : "Accounts not cleared"}
        </Label>
      </div>

      <Banner className="khm-accounts-banner" role="status">
        {snapshot.screen_truth} Screen hectares stay on {snapshot.screen_area_crs}. SEEA
        hectares on this page use {snapshot.accounts_crs}. Missing values are shown as{" "}
        <code>..</code>, never as zero.
      </Banner>

      <p className="khm-accounts-lead">
        Extent account for {snapshot.ecosystem.name} ({snapshot.ecosystem.get}) in{" "}
        {snapshot.eaa.name}. Annual series {snapshot.source_product.series_start}–
        {snapshot.source_product.series_end}. SEEA opening{" "}
        {snapshot.source_product.opening_year}, closing {snapshot.source_product.closing_year}.
        Source: {snapshot.source_product.name} ({snapshot.source_product.licence}). Condition,
        services, and asset value stay <code>..</code> until they are measured.
      </p>

      {extent && (
        <section aria-labelledby="khm-accounts-extent">
          <Title headingLevel="h2" id="khm-accounts-extent">
            Mangrove extent account
          </Title>
          <p className="khm-accounts-method">
            {extent.change_basis === "net_only"
              ? "Net change only. Additions and reductions stay .. because a transition matrix was not compiled."
              : `Change basis: ${extent.change_basis}`}{" "}
            Quality flag {cell(extent.quality_flag)}. {extent.status}.
          </p>
          <div className="khm-accounts-table-wrap">
            <table className="khm-accounts-table">
              <caption>
                SEEA extent, hectares on {snapshot.accounts_crs}. Draft / UNVERIFIED.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Ecosystem</th>
                  <th scope="col">Opening {extent.opening_year} (ha)</th>
                  <th scope="col">Additions (ha)</th>
                  <th scope="col">Reductions (ha)</th>
                  <th scope="col">Closing {extent.closing_year} (ha)</th>
                  <th scope="col">Net change (ha)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">
                    {extent.ecosystem_name} ({extent.ecosystem_get})
                  </th>
                  <td>{cell(extent.opening_ha)}</td>
                  <td>{cell(extent.additions_ha)}</td>
                  <td>{cell(extent.reductions_ha)}</td>
                  <td>{cell(extent.closing_ha)}</td>
                  <td>{cell(extent.net_change_ha)}</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      )}

      <section aria-labelledby="khm-accounts-2015">
        <Title headingLevel="h2" id="khm-accounts-2015">
          2015 mangrove extent
        </Title>
        {snapshot.additional_extent_years.map((row) => (
          <div key={String(row.year)}>
            <p className="khm-accounts-method">
              {row.reason} {row.status}.
            </p>
            <div className="khm-accounts-table-wrap">
              <table className="khm-accounts-table">
                <caption>
                  {row.year} mangrove extent, hectares on {row.crs}. Draft / UNVERIFIED.
                </caption>
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Coastal four (ha)</th>
                    <th scope="col">Koh Kong</th>
                    <th scope="col">Preah Sihanouk</th>
                    <th scope="col">Kampot</th>
                    <th scope="col">Kep</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">{row.year}</th>
                    <td>{cell(row.extent_ha)}</td>
                    <td>{cell(row.koh_kong_ha)}</td>
                    <td>{cell(row.preah_sihanouk_ha)}</td>
                    <td>{cell(row.kampot_ha)}</td>
                    <td>{cell(row.kep_ha)}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>

      <section aria-labelledby="khm-accounts-series">
        <Title headingLevel="h2" id="khm-accounts-series">
          Annual extent time series
        </Title>
        <p className="khm-accounts-method">
          One stock for each GMW v4.1.12 year {snapshot.source_product.series_start}–
          {snapshot.source_product.series_end}. Consecutive-year differences are net change
          only. Years before 2000 are flagged as infilled.
        </p>
        <AccountsChart rows={snapshot.timeseries} />
        <div className="khm-accounts-table-toggle">
          <Switch
            id="khm-accounts-series-table"
            label="Show annual table"
            isChecked={showSeriesTable}
            onChange={(_event, checked) => setShowSeriesTable(checked)}
          />
        </div>
        {showSeriesTable && (
          <div className="khm-accounts-table-wrap">
            <table className="khm-accounts-table">
              <caption>
                Annual mangrove extent, hectares on {snapshot.accounts_crs}. Draft / UNVERIFIED.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  <th scope="col">Coastal four (ha)</th>
                  <th scope="col">Net vs previous year (ha)</th>
                  <th scope="col">Koh Kong</th>
                  <th scope="col">Preah Sihanouk</th>
                  <th scope="col">Kampot</th>
                  <th scope="col">Kep</th>
                  <th scope="col">Note</th>
                </tr>
              </thead>
              <tbody>
                {snapshot.timeseries.map((row) => (
                  <tr key={String(row.year)}>
                    <th scope="row">{row.year}</th>
                    <td>{cell(row.extent_ha)}</td>
                    <td>{cell(row.net_change_from_previous_ha)}</td>
                    <td>{cell(row.koh_kong_ha)}</td>
                    <td>{cell(row.preah_sihanouk_ha)}</td>
                    <td>{cell(row.kampot_ha)}</td>
                    <td>{cell(row.kep_ha)}</td>
                    <td>
                      {String(row.pre2000_infilled) === "true" || row.pre2000_infilled === true
                        ? "Pre-2000 infill"
                        : ""}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section aria-labelledby="khm-accounts-province">
        <Title headingLevel="h2" id="khm-accounts-province">
          Province split of the same rows
        </Title>
        <p className="khm-accounts-method">
          Same GMW product and {snapshot.accounts_crs} clip to L20. Tables only — no
          choropleth.
        </p>
        <div className="khm-accounts-table-wrap">
          <table className="khm-accounts-table">
            <caption>Coastal four provinces. Draft / UNVERIFIED.</caption>
            <thead>
              <tr>
                <th scope="col">Province</th>
                <th scope="col">Opening (ha)</th>
                <th scope="col">Additions (ha)</th>
                <th scope="col">Reductions (ha)</th>
                <th scope="col">Closing (ha)</th>
                <th scope="col">Net change (ha)</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.province_extent.map((row) => (
                <tr key={row.province}>
                  <th scope="row">{row.province}</th>
                  <td>{cell(row.opening_ha)}</td>
                  <td>{cell(row.additions_ha)}</td>
                  <td>{cell(row.reductions_ha)}</td>
                  <td>{cell(row.closing_ha)}</td>
                  <td>{cell(row.net_change_ha)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="khm-accounts-gaps">
        <Title headingLevel="h2" id="khm-accounts-gaps">
          Later accounts — gaps
        </Title>
        <div className="khm-accounts-table-wrap">
          <table className="khm-accounts-table">
            <caption>Unmeasured rows. Missing is .. , not 0.</caption>
            <thead>
              <tr>
                <th scope="col">Account</th>
                <th scope="col">Row</th>
                <th scope="col">Value</th>
                <th scope="col">Why it is a gap</th>
              </tr>
            </thead>
            <tbody>
              {snapshot.gaps.map((row) => (
                <tr key={`${row.account}-${row.row}`}>
                  <th scope="row">{row.account}</th>
                  <td>{row.row}</td>
                  <td>{cell(row.value)}</td>
                  <td>{row.reason}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="khm-accounts-refused">
        <Title headingLevel="h2" id="khm-accounts-refused">
          Numbers not used as accounts
        </Title>
        <ul className="khm-accounts-refused">
          {snapshot.refused_numbers.map((item) => (
            <li key={item.item}>
              <strong>{item.item}.</strong> {item.reason}
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="khm-accounts-notes">
        <Title headingLevel="h2" id="khm-accounts-notes">
          Method notes
        </Title>
        <p>
          {snapshot.source_product.citation} Boundary: {snapshot.boundary.citation}{" "}
          {snapshot.source_product.note}
        </p>
        <pre className="khm-accounts-notes">{notes}</pre>
        <p className="khm-accounts-downloads">
          <Button
            variant="secondary"
            component="a"
            href={oceanAccountsUrl(snapshot.downloads.extent_csv)}
            download
          >
            Download extent CSV
          </Button>{" "}
          <Button
            variant="secondary"
            component="a"
            href={oceanAccountsUrl(snapshot.downloads.timeseries_csv)}
            download
          >
            Download time series CSV
          </Button>{" "}
          <Button
            variant="secondary"
            component="a"
            href={oceanAccountsUrl(snapshot.downloads.additional_year_csv)}
            download
          >
            Download 2015 CSV
          </Button>{" "}
          <Button
            variant="link"
            component="a"
            href={oceanAccountsUrl(snapshot.downloads.notes)}
            download
          >
            Download notes
          </Button>
        </p>
      </section>

      <p className="khm-accounts-foot">
        Snapshot {snapshot.snapshot_id} · built {snapshot.built} · clearance{" "}
        {snapshot.accounts_clearance}. SDF stays {snapshot.sdf.replaceAll("_", " ")}.{" "}
        {snapshot.accounting_bot}. The restoration screen is a separate product:{" "}
        <a href="#home">Frame</a>.
      </p>
    </PageSection>
  );
}
