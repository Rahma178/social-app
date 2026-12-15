"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const success_responce_1 = require("../../common/utilitis/success.responce");
const globalErrorHandling_1 = require("../../common/utilitis/globalErrorHandling");
const comment_repository_1 = __importDefault(require("../../DB/repository/comment.repository"));
const post_repository_1 = __importDefault(require("../../DB/repository/post.repository"));
const post_utils_1 = require("../../common/utilitis/post.utils");
const post_enum_1 = require("../../common/enum/post.enum");
const mongoose_1 = require("mongoose");
const node_crypto_1 = require("node:crypto");
const notification_service_1 = __importDefault(require("../../common/service/notification.service"));
const user_repository_1 = require("../../DB/repository/user.repository");
const redis_connection_1 = __importDefault(require("../../DB/redis.connection"));
const s3_service_1 = require("../../common/service/s3.service");
const notification_repository_1 = __importDefault(require("../../DB/repository/notification.repository"));
class CommentService {
    _commentRepo = comment_repository_1.default;
    _postRepo = post_repository_1.default;
    _userRepo = new user_repository_1.UserRepository();
    s3Service = new s3_service_1.S3Service();
    _notificationRepo = notification_repository_1.default;
    async getRootPost(comment) {
        let current = comment;
        while (current.onModel === post_enum_1.onModelEnum.Comment) {
            current = await this._commentRepo.findOne({ filter: { _id: current.refId } });
            if (!current)
                return null;
        }
        return this._postRepo.findOne({ filter: { _id: current.refId } });
    }
    async resolveMentions(tags, senderId) {
        const mentions = [];
        const fcmTokens = [];
        if (!tags?.length)
            return { mentions, fcmTokens };
        const users = await this._userRepo.find({
            filter: { _id: { $in: tags.map((id) => new mongoose_1.Types.ObjectId(id)) } },
        });
        if (users.length !== tags.length) {
            throw new globalErrorHandling_1.AppError("some of tag id not exist", 404);
        }
        for (const user of users) {
            if (senderId.toString() === user._id.toString()) {
                throw new globalErrorHandling_1.AppError("you can not tag yourself", 400);
            }
            mentions.push(user._id);
            const tokens = await redis_connection_1.default.getFCMs(user._id);
            fcmTokens.push(...tokens);
        }
        return { mentions, fcmTokens };
    }
    async notify(recipientId, senderId, type, targetId) {
        if (recipientId.toString() === senderId.toString())
            return;
        await this._notificationRepo.create({ recipientId, senderId, type, targetId });
    }
    createComment = (0, success_responce_1.successResponse)(async (req, res, next) => {
        if (!req.user)
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        const { content, tags } = req.body;
        const { postId } = req.params;
        const post = await this._postRepo.findOne({
            filter: {
                _id: new mongoose_1.Types.ObjectId(postId),
                $or: [...(0, post_utils_1.PostAvailability)(req)],
                allowComment: post_enum_1.AllowEnum.allow,
            },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("post not found or you can not comment on this post", 404);
        }
        const { mentions, fcmTokens } = await this.resolveMentions(tags, req.user._id);
        const folderId = (0, node_crypto_1.randomUUID)();
        let urls = [];
        if (req.files?.length) {
            urls = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${post.folderId}/comments/${folderId}`,
            }));
        }
        const Comment = await this._commentRepo.create({
            content,
            tags: mentions,
            folderId,
            attachments: urls,
            createdBy: req.user._id,
            refId: post._id,
            onModel: post_enum_1.onModelEnum.Post,
        });
        if (!Comment) {
            await this.s3Service.deleteFiles(urls);
            throw new globalErrorHandling_1.AppError("failed to create comment", 500);
        }
        if (fcmTokens.length) {
            await notification_service_1.default.sendNotifications({
                tokens: fcmTokens,
                data: {
                    title: "you have new tag on Comment ",
                    body: "new mention",
                },
            });
        }
        // Notifications: كل واحد اتعمله tag
        for (const userId of mentions) {
            await this.notify(userId, req.user._id, post_enum_1.NotificationTypeEnum.tag, Comment._id);
        }
        // Notification: صاحب البوست (لو مش هو اللي كومنت)
        // ولو هو نفسه متاج، مش هيتكرر له إشعار
        const postOwnerAlreadyTagged = mentions.some((id) => id.toString() === post.createdBy.toString());
        if (!postOwnerAlreadyTagged) {
            await this.notify(post.createdBy, req.user._id, post_enum_1.NotificationTypeEnum.comment, Comment._id);
        }
        return Comment;
    });
    getPostComments = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { postId } = req.params;
        const post = await this._postRepo.findOne({
            filter: { _id: postId },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("Post not found", 404);
        }
        const comments = await this._commentRepo.find({
            filter: { refId: postId, onModel: post_enum_1.onModelEnum.Post },
        });
        const replies = await this._commentRepo.find({
            filter: {
                refId: { $in: comments.map((c) => c._id) },
                onModel: post_enum_1.onModelEnum.Comment,
            },
        });
        const data = comments.map((c) => ({
            ...(c.toObject ? c.toObject() : c),
            replies: replies.filter((r) => r.refId.toString() === c._id.toString()),
        }));
        return {
            status: 200,
            data,
        };
    });
    getSingleComment = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { commentId } = req.params;
        const comment = await this._commentRepo.findOne({
            filter: { _id: commentId },
        });
        if (!comment) {
            throw new globalErrorHandling_1.AppError("Comment not found", 404);
        }
        return {
            status: 200,
            data: comment,
        };
    });
    updateComment = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { commentId } = req.params;
        const { content } = req.body;
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        }
        const comment = await this._commentRepo.findOneAndUpdate({
            filter: {
                _id: commentId,
                createdBy: req.user._id,
            },
            update: {
                content,
            },
        });
        if (!comment) {
            throw new globalErrorHandling_1.AppError("Comment not found or unauthorized", 404);
        }
        return {
            status: 200,
            data: comment,
        };
    });
    deleteComment = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { commentId } = req.params;
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        }
        const comment = await this._commentRepo.findOne({
            filter: { _id: commentId },
        });
        if (!comment) {
            throw new globalErrorHandling_1.AppError("Comment not found", 404);
        }
        const post = await this.getRootPost(comment);
        if (!post) {
            throw new globalErrorHandling_1.AppError("Post not found", 404);
        }
        const isCommentOwner = comment.createdBy.toString() === req.user._id.toString();
        const isPostOwner = post.createdBy.toString() === req.user._id.toString();
        if (!isCommentOwner && !isPostOwner) {
            throw new globalErrorHandling_1.AppError("You are not authorized to delete this comment", 403);
        }
        const ids = [comment._id];
        let level = [comment._id];
        while (level.length) {
            const children = await this._commentRepo.find({
                filter: { refId: { $in: level }, onModel: post_enum_1.onModelEnum.Comment },
            });
            level = children.map((c) => c._id);
            ids.push(...level);
        }
        await this._commentRepo.deleteMany({ filter: { _id: { $in: ids } } });
        await this._notificationRepo.deleteMany({
            filter: { targetId: { $in: ids } },
        });
        return {
            status: 200,
            message: "Comment deleted successfully",
        };
    });
    createReplyComment = (0, success_responce_1.successResponse)(async (req, res, next) => {
        if (!req.user)
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        const { content, tags } = req.body;
        const { commentId } = req.params;
        const parent = await this._commentRepo.findOne({
            filter: { _id: new mongoose_1.Types.ObjectId(commentId) },
        });
        if (!parent)
            throw new globalErrorHandling_1.AppError("comment not found", 404);
        const rootPost = await this.getRootPost(parent);
        if (!rootPost)
            throw new globalErrorHandling_1.AppError("post not found", 404);
        const post = await this._postRepo.findOne({
            filter: {
                _id: rootPost._id,
                $or: [...(0, post_utils_1.PostAvailability)(req)],
                allowComment: post_enum_1.AllowEnum.allow,
            },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("post not found or you can not comment on this post", 404);
        }
        const { mentions, fcmTokens } = await this.resolveMentions(tags, req.user._id);
        const folderId = (0, node_crypto_1.randomUUID)();
        let urls = [];
        if (req.files?.length) {
            urls = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${post.folderId}/comments/${folderId}`,
            }));
        }
        const reply = await this._commentRepo.create({
            content,
            tags: mentions,
            folderId,
            attachments: urls,
            createdBy: req.user._id,
            refId: parent._id,
            onModel: post_enum_1.onModelEnum.Comment,
        });
        if (!reply) {
            await this.s3Service.deleteFiles(urls);
            throw new globalErrorHandling_1.AppError("failed to create reply", 500);
        }
        if (fcmTokens.length) {
            await notification_service_1.default.sendNotifications({
                tokens: fcmTokens,
                data: {
                    title: "you have new tag on Comment ",
                    body: "new mention",
                },
            });
        }
        for (const userId of mentions) {
            await this.notify(userId, req.user._id, post_enum_1.NotificationTypeEnum.tag, reply._id);
        }
        const parentOwnerAlreadyTagged = mentions.some((id) => id.toString() === parent.createdBy.toString());
        if (!parentOwnerAlreadyTagged) {
            await this.notify(parent.createdBy, req.user._id, post_enum_1.NotificationTypeEnum.reply, reply._id);
        }
        return reply;
    });
}
exports.default = new CommentService();
