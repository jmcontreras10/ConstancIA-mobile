import bundled from '@/shared/exercises/catalog.json';
import { mergeCatalogs } from '@/shared/exercises/exercises';
import { type Catalog, catalogSchema } from '@/shared/types/exercise';

import { getDatabase } from './database';
import { createQueue } from './inOrder';

const inOrder = createQueue();

/** The catalog inside the app, so there are exercises without any connection. */
const included: Catalog = catalogSchema.parse(bundled);

async function get(): Promise<Catalog> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ doc: string }>('SELECT doc FROM catalog');
  return row ? mergeCatalogs(included, JSON.parse(row.doc) as Catalog) : included;
}

/**
 * The only code that reads and writes the catalog of exercises. The app includes one, and a newer
 * one can be saved over it.
 */
export const catalogRepo = {
  table: 'catalog',
  get,

  /**
   * Where a server will deliver new and corrected exercises. A catalog that is not valid is
   * rejected whole, and one that is not newer changes nothing.
   */
  update: (received: unknown) =>
    inOrder(async () => {
      const valid = catalogSchema.parse(received);
      const current = await get();
      if (valid.version <= current.version) return;

      const db = await getDatabase();
      await db.runAsync(
        "INSERT INTO catalog (id, doc) VALUES ('catalog', ?) ON CONFLICT (id) DO UPDATE SET doc = excluded.doc",
        JSON.stringify(mergeCatalogs(current, valid)),
      );
    }),
};
