/**
 * Response helpers.
 *
 * Every response that can carry user data is marked no-store. Nothing that
 * touches an upload or a processing result may ever be publicly cached.
 */

export const NO_STORE_HEADERS = {
  "Cache-Control": "no-store, no-cache, must-revalidate, private",
  Pragma: "no-cache",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
};

export function json(body, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      ...NO_STORE_HEADERS,
      ...extraHeaders,
    },
  });
}

export function binary(bytes, contentType, extraHeaders = {}) {
  return new Response(bytes, {
    status: 200,
    headers: {
      "Content-Type": contentType,
      ...NO_STORE_HEADERS,
      ...extraHeaders,
    },
  });
}

export function tooLarge(limitBytes) {
  return json(
    {
      error: "payload_too_large",
      limitBytes,
      hint: "Process this file locally in the browser instead.",
    },
    413,
  );
}

export function unavailable(feature, reason) {
  return json({ error: "feature_unavailable", feature, reason }, 503);
}

export function badRequest(reason) {
  return json({ error: "bad_request", reason }, 400);
}

export function methodNotAllowed(allow) {
  return json({ error: "method_not_allowed", allow }, 405, { Allow: allow });
}
