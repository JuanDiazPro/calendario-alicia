const BULB_COLORS = ["#f4d58d", "#e0455a", "#fdf6e9", "#e6c37c"];

export default function Lights() {
  const points: { x: number; y: number }[] = [];
  for (let x = 0; x <= 1440; x += 30) {
    points.push({ x, y: 30 + Math.sin(x / 105) * 20 + Math.sin(x / 47) * 4 });
  }
  const path = points
    .map((point, index) => `${index === 0 ? "M" : "L"}${point.x},${point.y}`)
    .join(" ");

  return (
    <svg
      className="lights"
      viewBox="0 0 1440 90"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d={path} fill="none" stroke="rgba(230,195,124,0.28)" strokeWidth="1.4" />
      {points
        .filter((_, index) => index % 3 === 0)
        .map((point, index) => (
          <g key={index}>
            <circle
              cx={point.x}
              cy={point.y}
              r="7"
              fill={BULB_COLORS[index % BULB_COLORS.length]}
              opacity="0.14"
            />
            <circle
              className="bulb"
              style={{ animationDelay: `${(index % 7) * 0.45}s` }}
              cx={point.x}
              cy={point.y}
              r="2.6"
              fill={BULB_COLORS[index % BULB_COLORS.length]}
            />
          </g>
        ))}
    </svg>
  );
}
