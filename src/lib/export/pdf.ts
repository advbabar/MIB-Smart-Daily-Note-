import { NotoNaskhArabic_400Regular } from '@expo-google-fonts/noto-naskh-arabic/400Regular';
import { NotoSans_400Regular } from '@expo-google-fonts/noto-sans/400Regular';
import { NotoSansBengali_400Regular } from '@expo-google-fonts/noto-sans-bengali/400Regular';
import { Asset } from 'expo-asset';
import { Directory, File, Paths } from 'expo-file-system';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { buildPdfHtml, ExportNote } from './html';

export const exportDir = () => {
  const dir = new Directory(Paths.cache, 'exports');
  dir.create({ idempotent: true, intermediates: true });
  return dir;
};

async function base64Of(module: number) {
  const asset = await Asset.fromModule(module).downloadAsync();
  return new File(asset.localUri!).base64();
}

/** Copies a temporary export into our own folder under a readable name, then opens the share sheet. */
export async function shareFile(uri: string, name: string, mimeType: string) {
  const target = new File(exportDir(), name);
  if (target.exists) target.delete();
  const source = new File(uri);
  await source.copy(target);
  source.delete(); // keep a single cached copy
  if (!(await Sharing.isAvailableAsync())) throw new Error('Sharing is not available on this device.');
  await Sharing.shareAsync(target.uri, { mimeType, dialogTitle: name });
}

export async function sharePdf(note: ExportNote, hide: boolean, watermark: boolean) {
  const [latin, bengali, arabic] = await Promise.all(
    [NotoSans_400Regular, NotoSansBengali_400Regular, NotoNaskhArabic_400Regular].map(base64Of),
  );
  const { uri } = await Print.printToFileAsync({ html: buildPdfHtml(note, { latin, bengali, arabic }, hide, watermark) });
  await shareFile(uri, `MIB-note-${Date.now()}.pdf`, 'application/pdf');
}
