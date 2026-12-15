import { z } from "zod";
import { generalRules } from "../../common/utilitis/generalRules";

const commentBody = z
  .strictObject({
    content: z.string().min(1).trim().optional(),
    attachments: z.array(generalRules.file).optional(),
    tags: z.array(generalRules.id).optional(),
  })
  .superRefine((args, ctx) => {
    if (!args.content && !args.attachments?.length) {
      ctx.addIssue({
        code: "custom",
        message: "content is required",
        path: ["content"],
      });
    }

    if (args.tags?.length) {
      const uniqueTags = new Set(args.tags);
      if (args.tags.length !== uniqueTags.size) {
        ctx.addIssue({
          code: "custom",
          message: "Duplicate on tags id",
          path: ["tags"],
        });
      }
    }
  });

export const createCommentSchema = {
  params: z.strictObject({
    postId: generalRules.id,
  }),
  body: commentBody,
};

// POST /:commentId/reply
export const createReplySchema = {
  params: z.strictObject({
    commentId: generalRules.id,
  }),
  body: commentBody,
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