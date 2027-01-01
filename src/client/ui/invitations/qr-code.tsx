import { useMemo } from "react";
import { encode } from "uqr";

// Any text as a code that a phone's camera can read.
export function QrCode({
  text,
  label,
  className,
}: {
  text: string;
  label: string;
  className?: string;
}) {
  const { size, squares } = useMemo(() => {
    const code = encode(text, { border: 2 });
    return {
      size: code.size,
      squares: code.data
        .flatMap((row, y) => row.map((isDark, x) => (isDark ? `M${x} ${y}h1v1h-1z` : "")))
        .join(""),
    };
  }, [text]);

  return (
    <svg
      role="img"
      aria-label={label}
      viewBox={`0 0 ${size} ${size}`}
      shapeRendering="crispEdges"
      className={className}
    >
      <path d={`M0 0h${size}v${size}h-${size}z`} fill="white" />
      <path d={squares} fill="black" />
    </svg>
  );
}
