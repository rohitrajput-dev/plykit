import {support} from "./support.js";
import QRCode from "qrcode/lib/browser.js";
import { PDFDocument } from "pdf-lib";

import {
  json,
  binary,
  tooLarge,
  unavailable,
  badRequest,
  methodNotAllowed,
} from "./lib/http.js";
import { LIMITS, readBodyCapped } from "./lib/guards.js";

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);

    // Anything that is not an API call is a static asset: served from the edge
    // cache, free and unlimited, and never invokes this script.
    if (!url.pathname.startsWith("/api/")) {
      return env.ASSETS.fetch(request);
    }

    try {
      if (request.method==='POST' && ['/api/qr','/api/pdf/merge'].includes(url.pathname) &&
          (request.headers.get('X-Plykit-Action')!=='process'||(request.headers.has('Origin')&&request.headers.get('Origin')!==url.origin)))return json({error:'invalid_origin_or_action'},403)
      switch (url.pathname) {
        case "/api/support": return await support(request,env);
        case "/api/health":
          return handleHealth(request, env);
        case "/api/qr":
          return await handleQr(request, url);
        case "/api/pdf/merge":
          return await handlePdfMerge(request);
        case "/api/ocr":
          return await handleOcr(request, env);
        default:
          return json({ error: "not_found" }, 404);
      }
    } catch (err) {
      // Never echo stack traces or file contents back to the client.

      return json({ error: "internal_error" }, 500);
    }
  },
};

/* ------------------------------------------------------------------ health */

function handleHealth(request, env) {
  if (request.method !== "GET") return methodNotAllowed("GET");
  return json({
    ok: true,

    features: {
      qr: true,
      pdfMerge: true,
      // OCR is deliberately not a backend feature. Tesseract.js runs in the
      // browser; this endpoint exists only to answer the capability probe.
      ocr: false,
    },
    limits: LIMITS,
  });
}

/* ---------------------------------------------------------------------- qr */

async function handleQr(request) {
  if(request.method!=='POST')return methodNotAllowed('POST')
  const b=await readBodyCapped(request,512)
  if(!b.ok)return tooLarge(512)
  try{
    const data=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b.bytes)
    if(!data.trim())return badRequest('missing_data')
    const {modules}=QRCode.create(data,{errorCorrectionLevel:'M'})
    return json({size:modules.size,bits:modules.data.join('')})
  }catch{return badRequest('invalid_qr_text')}
}
async function handlePdfMerge(request) {
  if (request.method !== "POST") return methodNotAllowed("POST");

  const contentType = request.headers.get("content-type") || "";
  if (!contentType.includes("multipart/form-data")) {
    return badRequest("expected_multipart_form_data");
  }

  const body = await readBodyCapped(request, LIMITS.pdfBytesTotal);
  if (!body.ok) return tooLarge(LIMITS.pdfBytesTotal);

  let form;
  try {
    form = await new Response(body.bytes, {
      headers: { "content-type": contentType },
    }).formData();
  } catch {
    return badRequest("malformed_multipart");
  }

  const files = [...form.values()].filter(
    (v) => typeof v === "object" && typeof v.arrayBuffer === "function",
  );

  if (files.length < 2) return badRequest("need_at_least_two_files");
  if (files.length > LIMITS.pdfMaxFiles) return badRequest("too_many_files");

  let count=0,total=0; const merged = await PDFDocument.create();

  for (const file of files) {
    if (file.size > LIMITS.pdfBytesPerFile) {
      return tooLarge(LIMITS.pdfBytesPerFile);
    }
    const bytes = new Uint8Array(await file.arrayBuffer());
    let source;
    try {
      if((total+=bytes.length)>1048576)return tooLarge(1048576)
      if(!new TextDecoder().decode(bytes.slice(0,1024)).includes('%PDF-')||!new TextDecoder().decode(bytes.slice(-2048)).includes('%%EOF'))return badRequest('invalid_pdf')
      source = await PDFDocument.load(bytes, {throwOnInvalidObject:true,
        // Reject encrypted documents rather than silently producing a broken file.
        ignoreEncryption: false,
        updateMetadata: false,
      });
    } catch {
      return badRequest("unreadable_pdf");
    }
    if(!source.getPageCount()||(count+=source.getPageCount())>20)return badRequest("page_limit")
    const pages = await merged.copyPages(source, source.getPageIndices());
    for (const page of pages) merged.addPage(page);
  }

  const out = await merged.save({ useObjectStreams: true });

  return binary(out, "application/pdf", {
    "Content-Disposition": 'attachment; filename="merged.pdf"',
  });
}

/* --------------------------------------------------------------------- ocr */

/**
 * OCR is NOT a backend feature.
 *
 * Tesseract.js needs Web Worker threading, which the Workers runtime does not
 * provide, and OCR is seconds of CPU against a 10 ms budget. The endpoint is
 * kept so the client capability probe has a stable answer, and it always
 * returns 503 so `withFallback()` routes to local processing.
 *
 * No Workers AI binding is configured. Nothing here can call a model.
 */
async function handleOcr(request) {
  if (request.method !== "POST") return methodNotAllowed("POST");
  return unavailable("ocr", "client_side_only");
}
