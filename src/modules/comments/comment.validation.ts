
import { z } from "zod";
import { generalRules } from "../../common/utilitis/generalRules";

export const createCommentSchema = {
  body: z.strictObject({
    content: z.string().min(1).trim().optional(),
    attachments: z.array(generalRules.file).optional(),
    postId: generalRules.id,
    commentId: generalRules.id.optional(),
    tags: z.array(generalRules.id).optional()
  }).superRefine((args, ctx) => {
    if (!args.content && !args.attachments?.length) {
      ctx.addIssue({
        code: "custom",
        message: "content is required",
        origin: ["content"]
      });
    }

    if (args?.tags?.length) {
      const uniqueTags = new Set(args.tags);
      if (args.tags.length !== uniqueTags.size) {
        ctx.addIssue({
          code: "custom",
          message: "Duplicate on tags id",
          origin: ["tags"]
        });
      }
    }
  })
};

export const updateCommentSchema = {
  body: z.strictObject({
    content: z.string().trim().min(1),
  }),
  params: z.strictObject({
    commentId: generalRules.id,
  }),
};

export const getPostCommentsSchema = {
  params: z.strictObject({
    postId: generalRules.id,
  }),
};

export const getSingleCommentSchema = {
  params: z.strictObject({
    commentId: generalRules.id,
  }),
};

