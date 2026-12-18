export type DeleteMediaObject = (key: string) => Promise<void>;

export function createDeleteMediaObject(bucket: R2Bucket): DeleteMediaObject {
  return async function deleteMediaObject(key) {
    await bucket.delete(key);
  };
}
