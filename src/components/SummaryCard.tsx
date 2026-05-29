interface Props {
  title: string;
  value: number | string;
  variant?: "primary" | "sky" | "indigo" | "amber";
}

const variants = {
  primary: "bg-blue-600 shadow-blue-600/20",
  sky: "bg-sky-500 shadow-sky-500/20",
  indigo: "bg-indigo-600 shadow-indigo-600/20",
  amber: "bg-amber-500 shadow-amber-500/20",
};

export default function SummaryCard({ title, value, variant = "primary" }: Props) {
  return (
    <div className={`${variants[variant]} rounded-xl p-6 text-white shadow-lg`}>
      <p className="text-sm text-blue-100 opacity-90">{title}</p>
      <p className="mt-2 text-3xl font-bold">{value}</p>
    </div>
  );
}
