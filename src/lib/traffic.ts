export type DensityLevel = "low" | "medium" | "high";

export function densityCardClasses(level: DensityLevel): string {
  const map: Record<DensityLevel, string> = {
    low: "border-emerald-200 bg-gradient-to-br from-emerald-50 to-white",
    medium: "border-amber-200 bg-gradient-to-br from-amber-50 to-white",
    high: "border-red-200 bg-gradient-to-br from-red-50 to-white",
  };
  return map[level] ?? map.low;
}

export function densityBadgeClasses(level: DensityLevel): string {
  const map: Record<DensityLevel, string> = {
    low: "bg-emerald-100 text-emerald-800",
    medium: "bg-amber-100 text-amber-800",
    high: "bg-red-100 text-red-800",
  };
  return map[level] ?? map.low;
}

export function densityBarColor(level: DensityLevel): string {
  const map: Record<DensityLevel, string> = {
    low: "bg-emerald-500",
    medium: "bg-amber-500",
    high: "bg-red-500",
  };
  return map[level] ?? map.low;
}
