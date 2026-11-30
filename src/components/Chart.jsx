import { useMemo, useRef, useState } from "react";
import { INVENTORY_SERIES } from "../lib/model.js";

const WIDTH = 900, HEIGHT = 320, PAD_LEFT = 40, PAD_RIGHT = 10, PAD_TOP = 14, PAD_BOTTOM = 26;

export default function Chart({ projection }) {
  const [hiddenSeries, setHiddenSeries] = useState(() => new Set());
  const svgRef = useRef(null);
  const [hoveredDay, setHoveredDay] = useState(null);

  const dayCount = projection.dias + 1;
  const maxValue = useMemo(
    () => Math.max(1, ...INVENTORY_SERIES.flatMap((series) => projection[series.key])),
    [projection]
  );
  const xForDay = (day) => PAD_LEFT + (day * (WIDTH - PAD_LEFT - PAD_RIGHT)) / (dayCount - 1);
  const yForValue = (value) => HEIGHT - PAD_BOTTOM - (value / maxValue) * (HEIGHT - PAD_TOP - PAD_BOTTOM);

  function toggleSeries(key) {
    setHiddenSeries((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function handleMouseMove(event) {
    const rect = svgRef.current.getBoundingClientRect();
    const relativeX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    let day = Math.round((relativeX - PAD_LEFT) / ((WIDTH - PAD_LEFT - PAD_RIGHT) / (dayCount - 1)));
    day = Math.max(0, Math.min(dayCount - 1, day));
    setHoveredDay(day);
  }

  const visibleSeries = INVENTORY_SERIES.filter((series) => !hiddenSeries.has(series.key));
  const gridSteps = [0, 1, 2, 3, 4];
  const tickInterval = 5;

  return (
    <div className="chartbox">
      <div className="chartwrap">
        <svg
          ref={svgRef}
          viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
          preserveAspectRatio="none"
          style={{ width: "100%", height: 320, display: "block" }}
          onMouseMove={handleMouseMove}
          onMouseLeave={() => setHoveredDay(null)}
        >
          {gridSteps.map((step) => {
            const value = (maxValue * step) / 4;
            return (
              <g key={step}>
                <line x1={PAD_LEFT} y1={yForValue(value)} x2={WIDTH - PAD_RIGHT} y2={yForValue(value)} stroke="var(--grid)" strokeWidth="1" />
                <text x={PAD_LEFT - 6} y={yForValue(value) + 3} textAnchor="end" fontSize="9" fill="var(--axis)">
                  {Math.round(value)}
                </text>
              </g>
            );
          })}
          {Array.from({ length: Math.ceil(dayCount / tickInterval) }, (_, n) => n * tickInterval).map((day) => (
            <text key={day} x={xForDay(day)} y={HEIGHT - 8} textAnchor="middle" fontSize="9" fill="var(--axis)">
              d{day}
            </text>
          ))}
          {visibleSeries.map((series) => (
            <polyline
              key={series.key}
              points={projection[series.key].map((value, day) => `${xForDay(day)},${yForValue(value)}`).join(" ")}
              fill="none"
              stroke={series.color}
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ))}
          {hoveredDay !== null && (
            <line x1={xForDay(hoveredDay)} y1={PAD_TOP} x2={xForDay(hoveredDay)} y2={HEIGHT - PAD_BOTTOM} stroke="var(--axis)" strokeWidth="1" />
          )}
        </svg>
        {hoveredDay !== null && (
          <div className="tooltip" style={{ left: `${(xForDay(hoveredDay) / WIDTH) * 100}%`, top: 20, opacity: 1 }}>
            <b>Día {hoveredDay}</b>
            {visibleSeries.map((series) => (
              <div key={series.key}>
                {series.label}: {Math.round(projection[series.key][hoveredDay]).toLocaleString("es-CO")}
              </div>
            ))}
          </div>
        )}
      </div>
      <div className="legend">
        {INVENTORY_SERIES.map((series) => (
          <button key={series.key} className={hiddenSeries.has(series.key) ? "off" : ""} onClick={() => toggleSeries(series.key)}>
            <i style={{ background: series.color }} />
            {series.label}
          </button>
        ))}
      </div>
      <details style={{ marginTop: 10 }}>
        <summary>Ver tabla de datos</summary>
        <div className="tablewrap">
          <table className="rules">
            <thead>
              <tr>
                <th>Día</th>
                {INVENTORY_SERIES.map((series) => <th key={series.key}>{series.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: Math.ceil(dayCount / 2) }, (_, n) => n * 2).map((day) => (
                <tr key={day}>
                  <td>{day}</td>
                  {INVENTORY_SERIES.map((series) => (
                    <td key={series.key}>{Math.round(projection[series.key][day]).toLocaleString("es-CO")}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}
