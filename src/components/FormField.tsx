interface Props {
  label: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export default function FormField({ label, error, children, className = "" }: Props) {
  return (
    <div className={className}>
      <label className="mb-1 block text-sm font-medium text-slate-700">{label}</label>
      {children}
      {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
    </div>
  );
}
