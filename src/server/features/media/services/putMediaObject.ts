export interface PutMediaObjectInput {
  key: string;
  body: ArrayBuffer;
  contentType: string;
}

export type PutMediaObject = (input: PutMediaObjectInput) => Promise<void>;

export function createPutMediaObject(bucket: R2Bucket): PutMediaObject {
  return async function putMediaObject(input) {
    await bucket.put(input.key, input.body, {
      httpMetadata: {
        contentType: input.contentType,
        cacheControl: 'public, max-age=31536000, immutable',
      },
    });
  };
}
