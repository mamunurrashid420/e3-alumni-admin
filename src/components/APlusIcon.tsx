/** The "A+" badge used for model tests: text rather than a lucide icon. */
export function APlusIcon({ className }: { className?: string }) {
  return (
    <span
      className={className}
      style={{ fontWeight: 700, lineHeight: 1, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}
    >
      A+
    </span>
  );
}
