/**
 * Dosyayı kullanıcıya verir. Paylaşım menüsü destekleniyorsa (iOS/Android) onu açar:
 * "Dosyalara Kaydet", Drive, e-posta seçilebilir. Desteklenmiyorsa indirir.
 * Dokunuşun içinde, senkron çağrılmalıdır.
 */
export async function saveFile(file: File): Promise<'shared' | 'downloaded' | 'cancelled'> {
  const nav = navigator as Navigator & { canShare?: (d: ShareData) => boolean };
  if (nav.share && nav.canShare?.({ files: [file] })) {
    try {
      await nav.share({ files: [file] });
      return 'shared';
    } catch (e) {
      if ((e as DOMException)?.name === 'AbortError') return 'cancelled';
      // Paylaşım başarısızsa indirmeye geçilir.
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = file.name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return 'downloaded';
}
