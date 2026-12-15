export default function Loading() {
  return (
    <div className="flex min-h-screen items-center justify-center">
      <span
        aria-label="Loading"
        className="h-8 w-8 animate-spin rounded-full border-2 border-gl-line border-t-gl-blue-accent"
      />
    </div>
  );
}
