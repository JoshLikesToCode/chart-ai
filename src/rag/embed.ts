// One-shot embed script. Run with `npm run embed` (loads .dev.vars).
// Resets the Upstash Vector index, then upserts every .md file in
// data/corpus/ as one record. Upstash generates the embeddings itself, so we
// only send the raw text on `data`.

import { readdir, readFile } from "node:fs/promises";
import { dirname, join, parse } from "node:path";
import { fileURLToPath } from "node:url";
import { getIndex } from "./vector-store";

const __dirname = dirname(fileURLToPath(import.meta.url));
const CORPUS_DIR = join(__dirname, "..", "..", "data", "corpus");

async function main() {
  const index = getIndex({
    UPSTASH_VECTOR_REST_URL: process.env.UPSTASH_VECTOR_REST_URL,
    UPSTASH_VECTOR_REST_TOKEN: process.env.UPSTASH_VECTOR_REST_TOKEN,
  });

  // Read the corpus BEFORE resetting. Otherwise a missing or empty folder
  // wipes the index and then fails, leaving it empty.
  const entries = await readdir(CORPUS_DIR).catch(() => {
    throw new Error(`Corpus folder not found: ${CORPUS_DIR}`);
  });
  const files = entries.filter((f) => f.endsWith(".md"));
  console.log(`Found ${files.length} corpus files in ${CORPUS_DIR}`);
  if (files.length === 0) {
    throw new Error(`No .md files in ${CORPUS_DIR}; not resetting the index.`);
  }

  console.log("Resetting index...");
  await index.reset();

  let ok = 0;
  let failed = 0;
  for (const file of files) {
    const id = parse(file).name;
    try {
      const content = await readFile(join(CORPUS_DIR, file), "utf8");
      await index.upsert({
        id,
        data: content,
        metadata: { source: file, content },
      });
      console.log(`  upserted ${id}`);
      ok++;
    } catch (err) {
      console.error(
        `  failed ${id}: ${err instanceof Error ? err.message : String(err)}`,
      );
      failed++;
    }
  }

  console.log(`Done. ${ok} upserted, ${failed} failed.`);
  if (failed > 0) process.exitCode = 1;
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
