import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

const folder = () => new Directory(Paths.document, 'photos');

/** The files of the photos. Only `photosRepo` uses them. */
export const photoFiles = {
  uri: (fileName: string) => new File(folder(), fileName).uri,

  /** Brings in the temporary copy that the camera or the gallery left. Returns its new name. */
  async add(uri: string): Promise<string> {
    folder().create({ intermediates: true, idempotent: true });
    const picked = new File(uri);
    const fileName = `${randomUUID()}${picked.extension.toLowerCase() || '.jpg'}`;
    await picked.move(new File(folder(), fileName));
    return fileName;
  },

  /** If it fails, a file that nothing uses is left behind, which is not worth an error. */
  remove(fileName: string) {
    try {
      new File(folder(), fileName).delete();
    } catch {
      // Nothing to do.
    }
  },
};
