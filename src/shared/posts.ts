import { z } from 'zod';

import { MediaAttachmentInputSchema, MediaAttachmentSchema } from './media';

export const PostStatusSchema = z.enum(['draft', 'published']);
export type PostStatus = z.infer<typeof PostStatusSchema>;

export const TagSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  slug: z.string().min(1),
});
export type Tag = z.infer<typeof TagSchema>;

const OptionalHttpUrlSchema = z
  .string()
  .trim()
  .url()
  .refine(
    (value) => value.startsWith('https://') || value.startsWith('http://'),
    'Link URL must start with http:// or https://',
  )
  .optional()
  .or(z.literal('').transform(() => undefined));

export const CreatePostInputSchema = z.object({
  title: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  slug: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  bodyMd: z.string().trim().min(1, 'Post content cannot be empty').max(50_000),
  linkUrl: OptionalHttpUrlSchema,
  linkTitle: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((value) => (value && value.length > 0 ? value : undefined)),
  status: PostStatusSchema.default('published'),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).default([]),
  media: z.array(MediaAttachmentInputSchema).max(10).default([]),
});

export type CreatePostInput = z.input<typeof CreatePostInputSchema>;

export const UpdatePostInputSchema = z.object({
  title: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined;
      if (value === null || value.length === 0) return null;
      return value;
    }),
  slug: z.string().trim().min(1).max(120).optional(),
  bodyMd: z.string().trim().min(1, 'Post content cannot be empty').max(50_000).optional(),
  linkUrl: z
    .union([
      z.null(),
      z.literal('').transform(() => null),
      z
        .string()
        .trim()
        .url()
        .refine(
          (value) => value.startsWith('https://') || value.startsWith('http://'),
          'Link URL must start with http:// or https://',
        ),
    ])
    .optional(),
  linkTitle: z
    .string()
    .trim()
    .max(200)
    .nullable()
    .optional()
    .transform((value) => {
      if (value === undefined) return undefined;
      if (value === null || value.length === 0) return null;
      return value;
    }),
  status: PostStatusSchema.optional(),
  tags: z.array(z.string().trim().min(1).max(40)).max(12).optional(),
  media: z.array(MediaAttachmentInputSchema).max(10).optional(),
});

export type UpdatePostInput = z.input<typeof UpdatePostInputSchema>;

export const PostSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  title: z.string().nullable(),
  bodyMd: z.string(),
  bodyHtml: z.string(),
  excerpt: z.string().nullable(),
  linkUrl: z.string().nullable(),
  linkTitle: z.string().nullable(),
  status: PostStatusSchema,
  publishedAt: z.string().nullable(),
  createdAt: z.string(),
  updatedAt: z.string(),
  tags: z.array(TagSchema),
  media: z.array(MediaAttachmentSchema),
});

export type Post = z.infer<typeof PostSchema>;

export const ListPostsResponseSchema = z.object({
  posts: z.array(PostSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  hasMore: z.boolean(),
});

export type ListPostsResponse = z.infer<typeof ListPostsResponseSchema>;
