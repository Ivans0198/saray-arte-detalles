// El nombre de cada foto es único y nunca se reescribe: puede guardarse un año.
const PERMANENT_CACHE = "public, max-age=31536000, immutable";

/** Entrega una foto subida por la administradora. */
export async function servePhoto(
  photos: R2Bucket,
  key: string,
): Promise<Response> {
  const photo = await photos.get(key);
  if (!photo) {
    return new Response("Esa foto no existe.", {
      status: 404,
      headers: { "Cache-Control": "no-store" },
    });
  }
  const headers = new Headers({
    "Cache-Control": PERMANENT_CACHE,
    ETag: photo.httpEtag,
    "X-Content-Type-Options": "nosniff",
  });
  photo.writeHttpMetadata(headers);
  return new Response(photo.body, { headers });
}
