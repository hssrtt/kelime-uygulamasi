import type { ReactNode } from 'react';

interface Props {
  children: ReactNode;
  /** Ekranın altında, başparmak bölgesinde sabit duran alan. */
  footer?: ReactNode;
}

/** Tek sütunlu ekran düzeni: içerik üstte, ana işlemler altta. */
export function Screen({ children, footer }: Props) {
  return (
    <>
      <main className="main in">{children}</main>
      <div className="foot">{footer}</div>
    </>
  );
}
