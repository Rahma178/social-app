
import { z } from "zod";
import { generalRules } from "../../common/utilitis/generalRules";

export const createCommentSchema = {
  body: z.strictObject({
    content: z.string().trim().min(1),
  }),
  params: z.strictObject({
    postId: generalRules.id,
  }),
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