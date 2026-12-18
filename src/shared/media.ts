import { z } from 'zod';

export const ALLOWED_MEDIA_MIME_TYPES = [
  'image/webp',
  'image/jpeg',
  'image/png',
  'image/avif',
] as const;

export type AllowedMediaMimeType = (typeof ALLOWED_MEDIA_MIME_TYPES)[number];

export const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB

export const MediaAttachmentInputSchema = z.object({
  r2Key: z.string().min(1).max(300),
  mimeType: z.enum(ALLOWED_MEDIA_MIME_TYPES),
  sizeBytes: z.number().int().positive().max(MAX_MEDIA_BYTES),
  width: z.number().int().positive().max(10000),
  height: z.number().int().positive().max(10000),
  alt: z.string().max(500).default(''),
});

export type MediaAttachmentInput = z.infer<typeof MediaAttachmentInputSchema>;

export const MediaAttachmentSchema = MediaAttachmentInputSchema.extend({
  id: z.string().min(1),
  url: z.string().min(1),
  position: z.number().int().nonnegative(),
});

export type MediaAttachment = z.infer<typeof MediaAttachmentSchema>;

export const UploadMediaResponseSchema = z.object({
  r2Key: z.string().min(1),
  url: z.string().min(1),
  mimeType: z.enum(ALLOWED_MEDIA_MIME_TYPES),
  sizeBytes: z.number().int().positive(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export type UploadMediaResponse = z.infer<typeof UploadMediaResponseSchema>;

export function buildMediaPublicUrl(r2Key: string): string {
  const normalized = r2Key.replace(/^\/+/, '');
  return `/media/${normalized}`;
}
