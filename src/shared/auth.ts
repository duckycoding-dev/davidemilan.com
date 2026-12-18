import { z } from 'zod';

export const AuthUserSchema = z.object({
  githubLogin: z.string(),
  githubId: z.number().int(),
  expiresAt: z.string(),
});

export type AuthUser = z.infer<typeof AuthUserSchema>;

export const AuthMeResponseSchema = z.discriminatedUnion('authenticated', [
  z.object({
    authenticated: z.literal(true),
    user: AuthUserSchema,
    devLoginEnabled: z.boolean(),
  }),
  z.object({
    authenticated: z.literal(false),
    devLoginEnabled: z.boolean(),
  }),
]);

export type AuthMeResponse = z.infer<typeof AuthMeResponseSchema>;
