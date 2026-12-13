import { strings } from '../i18n/strings';

/** Geçici ekran; ilgili adımda gerçek ekranla değiştirilecek. */
export function PlaceholderScreen({ title }: { title: string }) {
  return (
    <>
      <h1>{title}</h1>
      <p className="mut">{strings.common.comingSoon}</p>
    </>
  );
}
