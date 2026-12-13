/** Summit mark: a small mountain with a snow cap and a coral sun. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
      <path d="M3 34 L17 10 L24 22 L28 16 L37 34Z" fill="var(--peak)" />
      <path d="M17 10 L13 17 L16 16 L18 18 L21 15Z" fill="var(--snow)" />
      <circle cx="31" cy="9" r="4" fill="var(--acc)" />
    </svg>
  );
}
