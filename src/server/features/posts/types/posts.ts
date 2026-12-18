import type { AllowedMediaMimeType } from '@/shared/media';
import type { PostStatus } from '@/shared/posts';

export interface PostRecord {
  id: string;
  slug: string;
  title: string | null;
  bodyMd: string;
  bodyHtml: string;
  excerpt: string | null;
  linkUrl: string | null;
  linkTitle: string | null;
  status: PostStatus;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface PostMediaRecord {
  id: string;
  postId: string;
  r2Key: string;
  mimeType: string;
  sizeBytes: number;
  width: number;
  height: number;
  alt: string;
  position: number;
}

export interface PostTagRecord {
  postId: string;
  id: string;
  name: string;
  slug: string;
}

export interface NewMediaAttachmentRecord {
  id: string;
  r2Key: string;
  mimeType: AllowedMediaMimeType;
  sizeBytes: number;
  width: number;
  height: number;
  alt: string;
  position: number;
}

export interface NormalizedTagInput {
  name: string;
  slug: string;
}
