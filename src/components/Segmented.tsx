interface Props<T extends string | number> {
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
}

/** Bölümlü seçim (tema, seviye, soru sayısı). */
export function Segmented<T extends string | number>({ options, value, onChange, label }: Props<T>) {
  return (
    <div className="seg" role="group" aria-label={label} style={{ ['--n' as string]: options.length }}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
