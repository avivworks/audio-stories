// Hidden form inputs that carry ids through a server action.
export function HiddenFields({ ids }: { ids: Record<string, string> }) {
  return (
    <>
      {Object.entries(ids).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
    </>
  );
}
