import type { FighterStatus } from "@/shared-types/game/fight-recording";

// Where each status icon goes, centred on a point under a fighter's name. The pictures are still to
// come, so each is a marked empty slot.
const slots: Record<FighterStatus, { mark: string; colour: string }> = {
  injured: { mark: "INJ", colour: "#ff6b7d" },
  poisoned: { mark: "PSN", colour: "#7be36b" },
  hallucinating: { mark: "HAL", colour: "#c79bff" },
};

export function StatusIconSlots({
  statuses,
  x,
  y,
  size,
}: {
  statuses: FighterStatus[];
  x: number;
  y: number;
  // Of each slot.
  size: number;
}) {
  const gap = size * 0.15;
  const left = x - (statuses.length * (size + gap) - gap) / 2;
  return statuses.map((status, index) => {
    const { mark, colour } = slots[status];
    const slotX = left + index * (size + gap);
    return (
      <g key={status} role="img" aria-label={status}>
        <rect
          x={slotX}
          y={y}
          width={size}
          height={size}
          rx={size * 0.2}
          fill="#000a"
          stroke={colour}
          strokeWidth={size * 0.06}
          strokeDasharray={`${size * 0.18} ${size * 0.1}`}
        />
        <text
          x={slotX + size / 2}
          y={y + size * 0.64}
          textAnchor="middle"
          fontSize={size * 0.36}
          fill={colour}
        >
          {mark}
        </text>
      </g>
    );
  });
}
