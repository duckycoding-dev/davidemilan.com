export interface StoredMediaObject {
  body: ReadableStream;
  contentType: string;
  etag: string;
  size: number;
}

export type GetMediaObject = (key: string) => Promise<StoredMediaObject | undefined>;

export function createGetMediaObject(bucket: R2Bucket): GetMediaObject {
  return async function getMediaObject(key) {
    const object = await bucket.get(key);
    if (!object) {
      return undefined;
    }

    return {
      body: object.body,
      contentType: object.httpMetadata?.contentType ?? 'application/octet-stream',
      etag: object.httpEtag,
      size: object.size,
    };
  };
}
