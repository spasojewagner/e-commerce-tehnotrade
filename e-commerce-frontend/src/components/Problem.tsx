/** What a page shows when its data did not arrive. */
export function Problem({ error, retry }: { error: Error; retry?: () => void }) {
  return (
    <div role="alert" className="wrap py-14">
      <h2 className="text-2xl font-bold">Podaci nisu stigli</h2>
      <p className="mt-3 max-w-prose text-soft">{error.message}</p>
      <button type="button" className="btn-dark mt-6" onClick={retry ?? (() => location.reload())}>
        Pokušaj ponovo
      </button>
    </div>
  );
}
