"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getSingleCommentSchema = exports.getPostCommentsSchema = exports.updateCommentSchema = exports.createReplySchema = exports.createCommentSchema = void 0;
const zod_1 = require("zod");
const generalRules_1 = require("../../common/utilitis/generalRules");
const commentBody = zod_1.z
    .strictObject({
    content: zod_1.z.string().min(1).trim().optional(),
    attachments: zod_1.z.array(generalRules_1.generalRules.file).optional(),
    tags: zod_1.z.array(generalRules_1.generalRules.id).optional(),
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
exports.createCommentSchema = {
    params: zod_1.z.strictObject({
        postId: generalRules_1.generalRules.id,
    }),
    body: commentBody,
};
// POST /:commentId/reply
exports.createReplySchema = {
    params: zod_1.z.strictObject({
        commentId: generalRules_1.generalRules.id,
    }),
    body: commentBody,
};
exports.updateCommentSchema = {
    body: zod_1.z.strictObject({
        content: zod_1.z.string().trim().min(1),
    }),
    params: zod_1.z.strictObject({
        commentId: generalRules_1.generalRules.id,
    }),
};
exports.getPostCommentsSchema = {
    params: zod_1.z.strictObject({
        postId: generalRules_1.generalRules.id,
    }),
};
exports.getSingleCommentSchema = {
    params: zod_1.z.strictObject({
        commentId: generalRules_1.generalRules.id,
    }),
};
