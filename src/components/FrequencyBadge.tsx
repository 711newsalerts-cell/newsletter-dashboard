import type { FrequencyLevel } from "@/types";

interface FrequencyBadgeProps {
  count: number;
  level: FrequencyLevel;
}

const badgeClasses: Record<FrequencyLevel, string> = {
  green: "badge-green",
  amber: "badge-amber",
  red: "badge-red",
};

export default function FrequencyBadge({ count, level }: FrequencyBadgeProps) {
  return (
    <span className={badgeClasses[level]} title={`${count} posts in the last 7 days`}>
      {count} in 7d
    </span>
  );
}
