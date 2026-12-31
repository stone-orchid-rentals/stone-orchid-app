export function EmptyState({
  icon,
  title,
  hint,
}: {
  icon: React.ReactNode;
  title: string;
  hint?: string;
}) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-blush text-brand-gold">
        {icon}
      </div>
      <p className="font-brand-heading font-medium text-brand-plum">{title}</p>
      {hint && <p className="max-w-xs text-sm text-gray-500">{hint}</p>}
    </div>
  );
}
