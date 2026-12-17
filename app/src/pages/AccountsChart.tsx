import { useEffect, useId, useMemo, useState, type KeyboardEvent } from "react";
import { formatHectares } from "../lib/oceanAccounts";

type SeriesRow = {
  year: string | number;
  extent_ha: string | number | boolean | null;
};

type Point = {
  index: number;
  year: string;
  ha: number;
  label: string;
  x: number;
  y: number;
};

const WIDTH = 720;
const HEIGHT = 340;
const PAD = { top: 28, right: 24, bottom: 58, left: 108 };

function niceTicks(min: number, max: number, count = 5): number[] {
  const span = Math.max(max - min, 1);
  const raw = span / Math.max(count - 1, 1);
  const magnitude = 10 ** Math.floor(Math.log10(raw));
  const residual = raw / magnitude;
  const step = (residual <= 1 ? 1 : residual <= 2 ? 2 : residual <= 5 ? 5 : 10) * magnitude;
  const start = Math.floor(min / step) * step;
  const end = Math.ceil(max / step) * step;
  const ticks: number[] = [];
  for (let value = start; value <= end + step / 2; value += step) {
    ticks.push(Number(value.toFixed(4)));
  }
  return ticks;
}

function formatTick(value: number): string {
  return value.toLocaleString("en-AU", { maximumFractionDigits: 0 });
}

/** Annual extent chart. Axis ticks are scale marks; hover values come from the snapshot rows. */
export function AccountsChart({
  rows,
  areaLabel
}: {
  rows: SeriesRow[];
  areaLabel: string;
}) {
  const titleId = useId();
  const measured = useMemo(
    () =>
      rows
        .map((row, index) => {
          const ha = Number(row.extent_ha);
          if (!Number.isFinite(ha)) return null;
          return {
            index,
            year: String(row.year),
            ha,
            label: formatHectares(row.extent_ha)
          };
        })
        .filter((row): row is Omit<Point, "x" | "y"> => row !== null),
    [rows]
  );

  const [active, setActive] = useState<number | null>(null);
  const [narrow, setNarrow] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 47.9375rem)").matches : false
  );

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 47.9375rem)");
    const on = () => setNarrow(mq.matches);
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  useEffect(() => {
    setActive(null);
  }, [rows, areaLabel]);

  if (measured.length < 2) return null;

  const dataMin = Math.min(...measured.map((row) => row.ha));
  const dataMax = Math.max(...measured.map((row) => row.ha));
  const ticks = niceTicks(dataMin, dataMax);
  const yMin = ticks[0];
  const yMax = ticks[ticks.length - 1];
  const ySpan = yMax - yMin || 1;
  const plotW = WIDTH - PAD.left - PAD.right;
  const plotH = HEIGHT - PAD.top - PAD.bottom;
  const xAt = (index: number) =>
    PAD.left + (index * plotW) / Math.max(measured.length - 1, 1);
  const yAt = (ha: number) => PAD.top + plotH - ((ha - yMin) / ySpan) * plotH;

  const points: Point[] = measured.map((row, index) => ({
    ...row,
    x: xAt(index),
    y: yAt(row.ha)
  }));
  const line = points.map((point) => `${point.x},${point.y}`).join(" ");
  const firstYear = Number(points[0].year);
  const lastYear = Number(points[points.length - 1].year);
  const xTicks = points.filter((point) => {
    const year = Number(point.year);
    if (year === firstYear || year === lastYear) return true;
    if (year - firstYear < 8 || lastYear - year < 8) return false;
    return narrow ? year % 10 === 0 : year % 5 === 0;
  });
  const activePoint = active === null ? null : points[active];

  const move = (delta: number) => {
    setActive((current) => {
      const start = current ?? 0;
      return Math.min(points.length - 1, Math.max(0, start + delta));
    });
  };

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowUp") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowDown") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Home") {
      event.preventDefault();
      setActive(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setActive(points.length - 1);
    } else if (event.key === "Escape") {
      setActive(null);
    }
  };

  const nearest = (clientX: number, svg: SVGSVGElement) => {
    const box = svg.getBoundingClientRect();
    const x = ((clientX - box.left) / box.width) * WIDTH;
    let best = 0;
    let bestDist = Number.POSITIVE_INFINITY;
    points.forEach((point, index) => {
      const dist = Math.abs(point.x - x);
      if (dist < bestDist) {
        best = index;
        bestDist = dist;
      }
    });
    setActive(best);
  };

  return (
    <figure className="khm-accounts-chart-figure">
      <svg
        className="khm-accounts-chart"
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        tabIndex={0}
        aria-labelledby={titleId}
        aria-label={`${areaLabel} annual mangrove extent, ${points[0].year} to ${points[points.length - 1].year}, hectares`}
        onKeyDown={onKeyDown}
        onMouseLeave={() => setActive(null)}
        onMouseMove={(event) => nearest(event.clientX, event.currentTarget)}
        onFocus={() => setActive((current) => current ?? 0)}
        onBlur={() => setActive(null)}
      >
        <title id={titleId}>
          {areaLabel} annual mangrove extent from {points[0].year} to {points[points.length - 1].year}.
          Use arrow keys to read each year.
        </title>
        {ticks.map((tick) => {
          const y = yAt(tick);
          return (
            <g key={tick}>
              <line
                x1={PAD.left}
                x2={WIDTH - PAD.right}
                y1={y}
                y2={y}
                className="khm-accounts-chart-grid"
              />
              <text
                x={PAD.left - 10}
                y={tick === yMin ? y - 6 : y + 4}
                textAnchor="end"
                className="khm-accounts-chart-tick"
              >
                {formatTick(tick)}
              </text>
            </g>
          );
        })}
        <line
          x1={PAD.left}
          x2={PAD.left}
          y1={PAD.top}
          y2={HEIGHT - PAD.bottom}
          className="khm-accounts-chart-axis"
        />
        <line
          x1={PAD.left}
          x2={WIDTH - PAD.right}
          y1={HEIGHT - PAD.bottom}
          y2={HEIGHT - PAD.bottom}
          className="khm-accounts-chart-axis"
        />
        {xTicks.map((point) => (
          <g key={point.year}>
            <line
              x1={point.x}
              x2={point.x}
              y1={HEIGHT - PAD.bottom}
              y2={HEIGHT - PAD.bottom + 5}
              className="khm-accounts-chart-axis"
            />
            <text
              x={point.year === points[0].year ? point.x + 8 : point.year === points[points.length - 1].year ? point.x - 8 : point.x}
              y={HEIGHT - PAD.bottom + 20}
              textAnchor={point.year === points[0].year ? "start" : point.year === points[points.length - 1].year ? "end" : "middle"}
              className="khm-accounts-chart-tick"
            >
              {point.year}
            </text>
          </g>
        ))}
        <text
          x={18}
          y={PAD.top + plotH / 2}
          textAnchor="middle"
          transform={`rotate(-90 18 ${PAD.top + plotH / 2})`}
          className="khm-accounts-chart-axis-label"
        >
          Extent (ha)
        </text>
        <text
          x={PAD.left + plotW / 2}
          y={HEIGHT - 10}
          textAnchor="middle"
          className="khm-accounts-chart-axis-label"
        >
          Year
        </text>
        <polyline fill="none" className="khm-accounts-chart-line" points={line} />
        {points.map((point, index) => (
          <circle
            key={point.year}
            cx={point.x}
            cy={point.y}
            r={active === index ? 5 : 2.5}
            className={active === index ? "khm-accounts-chart-point is-active" : "khm-accounts-chart-point"}
          />
        ))}
        {activePoint && (
          <g className="khm-accounts-chart-tooltip" pointerEvents="none">
            <line
              x1={activePoint.x}
              x2={activePoint.x}
              y1={PAD.top}
              y2={HEIGHT - PAD.bottom}
              className="khm-accounts-chart-guide"
            />
            <rect
              x={Math.min(Math.max(activePoint.x - 90, PAD.left), WIDTH - PAD.right - 180)}
              y={Math.max(activePoint.y - 46, 4)}
              width={180}
              height={34}
              rx={4}
            />
            <text
              x={Math.min(Math.max(activePoint.x, PAD.left + 90), WIDTH - PAD.right - 90)}
              y={Math.max(activePoint.y - 24, 26)}
              textAnchor="middle"
            >
              {activePoint.year}: {activePoint.label} ha
            </text>
          </g>
        )}
      </svg>
      <figcaption className="khm-accounts-method" aria-live="polite">
        {activePoint
          ? `${activePoint.year}: ${activePoint.label} ha. Draft / UNVERIFIED.`
          : "Hover, tap, or focus the chart and use arrow keys to read a year. Values are shown to the nearest hectare. Draft / UNVERIFIED map area."}
      </figcaption>
    </figure>
  );
}
