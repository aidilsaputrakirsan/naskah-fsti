import { useCallback, useRef } from "react";
import {
  decodeSynctex,
  parseSynctex,
  sourceToSynctex,
  synctexToSource,
  type SynctexDocument,
  type SynctexPdfPosition,
  type SynctexSourceLocation
} from "./synctex";

type Cache = {
  bytes: Uint8Array;
  entry: string;
  document: Promise<SynctexDocument | null>;
};

/**
 * PDF ↔ source navigation for LaTeX previews. The SyncTeX file is parsed on
 * the first click after each compile, not during compilation, so typing and
 * previewing cost nothing extra.
 */
export function useLatexSync(synctex: Uint8Array | null, entryFilePath: string) {
  const cacheRef = useRef<Cache | null>(null);

  const load = useCallback(async (): Promise<SynctexDocument | null> => {
    if (!synctex || synctex.byteLength === 0) return null;
    const cached = cacheRef.current;
    if (cached && cached.bytes === synctex && cached.entry === entryFilePath) return cached.document;
    const document = decodeSynctex(synctex)
      .then((text) => parseSynctex(text, entryFilePath))
      .catch(() => null);
    cacheRef.current = { bytes: synctex, entry: entryFilePath, document };
    return document;
  }, [entryFilePath, synctex]);

  const pdfToSource = useCallback(
    async (position: SynctexPdfPosition): Promise<SynctexSourceLocation | null> => {
      const document = await load();
      return document ? synctexToSource(document, position) : null;
    },
    [load]
  );

  const sourceToPdf = useCallback(
    async (location: SynctexSourceLocation): Promise<SynctexPdfPosition | null> => {
      const document = await load();
      return document ? sourceToSynctex(document, location) : null;
    },
    [load]
  );

  return { available: !!synctex && synctex.byteLength > 0, pdfToSource, sourceToPdf };
}
