import { Chip, type ChipColor } from "@/components/base/badges/chip";

const TONES: ChipColor[] = [
  "orange",
  "lime",
  "rose",
  "yellow",
  "cyan",
  "blue",
  "purple",
  "neutral",
  "gray",
  "soft",
];

export function asChipColor(tone: string | null | undefined): ChipColor {
  return TONES.includes(tone as ChipColor) ? (tone as ChipColor) : "soft";
}

export function StatusChip({
  label,
  tone,
  variant = "caption",
  className,
}: {
  label: string;
  tone?: string | null;
  variant?: "bold" | "subtle" | "caption";
  className?: string;
}) {
  return (
    <Chip color={asChipColor(tone)} variant={variant} className={className}>
      {label}
    </Chip>
  );
}
