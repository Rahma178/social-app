import { z } from "zod";
import { AllowEnum, AvailabilityEnum } from "../../common/enum/post.enum";
import { generalRules } from "../../common/utilitis/generalRules";

export const createPostSchema = {
  body: z
    .strictObject({
      content: z.string().trim().optional(),
      attachments: z.array(generalRules.file).optional(),
      tags: z.array(generalRules.id).optional(),
      allowComment: z.enum(AllowEnum).default(AllowEnum.allow),
      availability: z.enum(AvailabilityEnum).default(AvailabilityEnum.public),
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
        if (uniqueTags.size !== args.tags.length) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate tags",
            path: ["tags"],
          });
        }
      }
    }),
};



export const updatePostSchema = {
  body: z
    .strictObject({
      content: z.string().trim().optional(),
      attachments: z.array(generalRules.file).optional(),
      tags: z.array(generalRules.id).optional(),
      allowComment: z.enum(AllowEnum).default(AllowEnum.allow),
      availability: z.enum(AvailabilityEnum).default(AvailabilityEnum.public),
    })
    .superRefine((args, ctx) => {
      if (args.tags?.length) {
        const uniqueTags = new Set(args.tags);
        if (uniqueTags.size !== args.tags.length) {
          ctx.addIssue({
            code: "custom",
            message: "Duplicate tags",
            path: ["tags"],
          });
        }
      }
    }),
};