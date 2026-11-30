import { Button, Popover } from "@patternfly/react-core";
import InfoCircleIcon from "@patternfly/react-icons/dist/esm/icons/info-circle-icon";
import type { CautionDriver } from "../lib/cautionDrivers";
import { driverStatusLabel } from "../lib/cautionDrivers";
import { lawNotesHref, type LawContextFlag } from "../lib/lawNotes";

const DRIVER_LAW_FLAG: Partial<Record<CautionDriver["id"], LawContextFlag>> = {
  tenure: "tenure",
  verra: "verra",
  pond: "pond",
  converted: "converted"
};

/** Info-icon popover for reason-to-pause prose — sits inline to the right of the label. */
export function DriverInfo({ driver }: { driver: CautionDriver }) {
  const status = driverStatusLabel(driver.status);
  const statusLine =
    driver.status === "live"
      ? driver.source
      : driver.status === "partial"
        ? `Partly checked. ${driver.source}`
        : `Not assessed. ${driver.source}`;
  const lawFlag = DRIVER_LAW_FLAG[driver.id];
  const lawHref = lawFlag ? lawNotesHref({ flags: [lawFlag] }) : null;

  return (
    <Popover
      headerContent={driver.label}
      bodyContent={
        <div className="pf-v6-u-font-size-sm">
          <p>{driver.holdsBack}</p>
          <p className="pf-v6-u-mt-sm">{statusLine}</p>
          {lawHref ? (
            <p className="pf-v6-u-mt-sm">
              <a href={lawHref}>About → Law notes</a> (matching context)
            </p>
          ) : null}
          {status ? (
            <p className="pf-v6-u-mt-sm">
              Status: <strong>{status}</strong>
            </p>
          ) : null}
        </div>
      }
      position="right"
      hasAutoWidth
    >
      <Button
        variant="plain"
        aria-label={`About ${driver.label}`}
        className="khm-provenance-info"
      >
        <InfoCircleIcon />
      </Button>
    </Popover>
  );
}
