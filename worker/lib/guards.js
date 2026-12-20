export const LIMITS={pdfBytesPerFile:524288,pdfBytesTotal:1064960,pdfMaxFiles:4,pdfContentBytes:1048576,pdfPages:20,qrBytes:512}
/** Read a request body with a hard byte ceiling. */
export async function readBodyCapped(request, maxBytes) {
  const declared = Number(request.headers.get("content-length") || 0);
  if (declared && declared > maxBytes) {
    return { ok: false, reason: "declared_too_large", bytes: declared };
  }

  if (!request.body) return { ok: true, bytes: new Uint8Array(0) };

  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel().catch(() => {});
      return { ok: false, reason: "stream_too_large", bytes: total };
    }
    chunks.push(value);
  }

  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return { ok: true, bytes: out };
}
