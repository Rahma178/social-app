"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePostSchema = exports.createPostSchema = void 0;
const zod_1 = require("zod");
const post_enum_1 = require("../../common/enum/post.enum");
const generalRules_1 = require("../../common/utilitis/generalRules");
exports.createPostSchema = {
    body: zod_1.z
        .strictObject({
        content: zod_1.z.string().trim().optional(),
        attachments: zod_1.z.array(generalRules_1.generalRules.file).optional(),
        tags: zod_1.z.array(generalRules_1.generalRules.id).optional(),
        allowComment: zod_1.z.enum(post_enum_1.AllowEnum).default(post_enum_1.AllowEnum.allow),
        availability: zod_1.z.enum(post_enum_1.AvailabilityEnum).default(post_enum_1.AvailabilityEnum.public),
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
exports.updatePostSchema = {
    body: zod_1.z
        .strictObject({
        content: zod_1.z.string().trim().optional(),
        attachments: zod_1.z.array(generalRules_1.generalRules.file).optional(),
        tags: zod_1.z.array(generalRules_1.generalRules.id).optional(),
        allowComment: zod_1.z.enum(post_enum_1.AllowEnum).default(post_enum_1.AllowEnum.allow),
        availability: zod_1.z.enum(post_enum_1.AvailabilityEnum).default(post_enum_1.AvailabilityEnum.public),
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
