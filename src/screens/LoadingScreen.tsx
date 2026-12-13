import { strings } from '../i18n/strings';

export function LoadingScreen() {
  return (
    <main className="main">
      <h1>{strings.appName}</h1>
      <p className="mut">{strings.loading}</p>
    </main>
  );
}
