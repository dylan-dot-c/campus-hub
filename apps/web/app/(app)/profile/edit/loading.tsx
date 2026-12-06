export default function Loading() {
  return (
    <div role="status" className="space-y-5">
      <span className="sr-only">Loading profile…</span>
      {[1, 2, 3].map((key) => (
        <div key={key} aria-hidden="true" className="space-y-3 rounded-lg border bg-card p-5 motion-safe:animate-pulse">
          <div className="h-5 w-32 rounded bg-muted" />
          <div className="h-10 rounded-md bg-muted" />
        </div>
      ))}
    </div>
  );
}
