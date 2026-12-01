type BadgeTone = "green" | "amber" | "red" | "gray";

const toneClasses: Record<BadgeTone, string> = {
  green: "bg-green-50 text-green-700 border-green-200",
  amber: "bg-amber-50 text-amber-700 border-amber-200",
  red: "bg-red-50 text-red-700 border-red-200",
  gray: "bg-gray-100 text-gray-600 border-gray-200",
};

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
}

const StatusBadge = ({ label, tone = "gray" }: StatusBadgeProps) => (
  <span
    className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${toneClasses[tone]}`}
  >
    {label}
  </span>
);

export default StatusBadge;
