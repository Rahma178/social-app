"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const crypto_1 = require("crypto");
const mongoose_1 = require("mongoose");
const redis_connection_1 = __importDefault(require("../../DB/redis.connection"));
const user_repository_1 = require("../../DB/repository/user.repository");
const success_responce_1 = require("../../common/utilitis/success.responce");
const globalErrorHandling_1 = require("../../common/utilitis/globalErrorHandling");
const post_repository_1 = __importDefault(require("../../DB/repository/post.repository"));
const s3_service_1 = require("../../common/service/s3.service");
const notification_service_1 = __importDefault(require("../../common/service/notification.service"));
const post_enum_1 = require("../../common/enum/post.enum");
class PostService {
    _userRepo = new user_repository_1.UserRepository();
    _postRepo = post_repository_1.default;
    s3Service = new s3_service_1.S3Service();
    createPost = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { content, allowComment, availability, tags } = req.body;
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        }
        let fcmTokens = [];
        let mentions = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags },
                },
            });
            if (users.length != tags.length) {
                throw new globalErrorHandling_1.AppError("some of id tags not exist");
            }
            for (const user of users) {
                if (user._id.toString() == req.user._id.toString())
                    throw new globalErrorHandling_1.AppError("you can not tag to your self");
                const tokens = await redis_connection_1.default.getFCMs(user._id);
                fcmTokens.push(...tokens);
                mentions.push(user._id);
            }
        }
        const folderId = (0, crypto_1.randomUUID)();
        let keys = [];
        if (req.files?.length) {
            keys = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${folderId}`,
            }));
        }
        const post = await this._postRepo.create({
            content,
            allowComment,
            availability,
            tags: mentions,
            createdBy: req.user._id,
            folderId,
            attachments: keys,
        });
        if (!post) {
            await this.s3Service.deleteFiles(keys);
            throw new globalErrorHandling_1.AppError("fail to create post", 400);
        }
        if (fcmTokens?.length) {
            await notification_service_1.default.sendNotifications({
                tokens: fcmTokens,
                data: {
                    title: `${req.user.fName} tag you in post`,
                    body: "you have new tag in post",
                },
            });
        }
        return post;
    });
    updatePost = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { content, allowComment, availability, tags, removeTags, removeFiles, } = req.body;
        const { postId } = req.params;
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("unAuthorized", 401);
        }
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
                createdBy: req.user._id,
            },
        });
        if (!post)
            throw new globalErrorHandling_1.AppError("post not found or unAuthorized");
        if (removeFiles?.length) {
            const invalidFiles = removeFiles.filter((file) => {
                return !post?.attachments?.includes(file);
            });
            if (invalidFiles.length) {
                throw new globalErrorHandling_1.AppError("some of removeFiles not found");
            }
            await this.s3Service.deleteFiles(removeFiles);
            post.attachments = post.attachments.filter((key) => !removeFiles?.includes(key));
        }
        const updatedTags = new Set(post.tags?.map((id) => id.toString()));
        removeTags?.forEach((tag) => {
            updatedTags.delete(tag);
        });
        let fcmTokens = [];
        if (tags?.length) {
            const users = await this._userRepo.find({
                filter: {
                    _id: { $in: tags },
                },
            });
            if (users.length !== tags.length) {
                throw new globalErrorHandling_1.AppError("some of id tags not exist");
            }
            for (const user of users) {
                if (user._id.toString() === req.user._id.toString()) {
                    throw new globalErrorHandling_1.AppError("you can not tag to your self");
                }
                const tokens = await redis_connection_1.default.getFCMs(user._id);
                fcmTokens.push(...tokens);
                updatedTags.add(user._id.toString());
            }
        }
        post.tags = [...updatedTags].map((id) => mongoose_1.Types.ObjectId.createFromHexString(id));
        if (req.files?.length) {
            const keys = (await this.s3Service.uploadFiles({
                files: req.files,
                path: `users/${req.user._id}/posts/${post.folderId}`,
            }));
            post.attachments = [...(post.attachments || []), ...keys];
        }
        if (content !== undefined)
            post.content = content;
        if (allowComment !== undefined)
            post.allowComment = allowComment;
        if (availability !== undefined)
            post.availability = availability;
        await post.save();
        if (fcmTokens?.length) {
            await notification_service_1.default.sendNotifications({
                tokens: fcmTokens,
                data: {
                    title: `${req.user.fName} tag you in post`,
                    body: "you have new tag in post",
                },
            });
        }
        await post.save();
        return {
            data: post
        };
    });
    getPosts = (0, success_responce_1.successResponse)(async (req, res, next) => {
        let { page, limit } = req.query;
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("unAuthorized", 401);
        }
        let pageNumber = Number(page) || 1;
        let limitNumber = Number(limit) || 5;
        if (pageNumber < 0)
            pageNumber = 1;
        if (limitNumber < 0)
            limitNumber = 5;
        const skip = (pageNumber - 1) * limitNumber;
        const posts = await this._postRepo.find({
            filter: {
                $or: [
                    { availability: post_enum_1.AvailabilityEnum.public },
                    { availability: post_enum_1.AvailabilityEnum.onlyMe, createdBy: req.user._id },
                    {
                        availability: post_enum_1.AvailabilityEnum.friends,
                        // createdBy: { $in: [...(req.user.friends || []), req.user._id] },
                    },
                    { tags: { $in: [req.user._id] } },
                ],
            },
            options: {
                limit: limitNumber,
                skip,
            },
        });
        return {
            status: 200,
            data: posts,
        };
    });
    likePost = (0, success_responce_1.successResponse)(async (req, res, next) => {
        let { postId } = req.params;
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
            },
        });
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        }
        const userId = req.user._id;
        if (!post)
            throw new globalErrorHandling_1.AppError("post not found", 404);
        const isLiked = post.likes?.some((id) => id.toString() === userId.toString());
        let updateQuery = isLiked
            ? { $pull: { likes: userId } }
            : { $addToSet: { likes: userId } };
        const data = await this._postRepo.findOneAndUpdate({
            filter: { _id: postId },
            update: updateQuery,
        });
        return {
            status: 200,
            data,
        };
    });
    deletePost = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { postId } = req.params;
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        }
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
                createdBy: req.user._id,
            },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("post not found or unauthorized", 404);
        }
        if (post.attachments?.length) {
            await this.s3Service.deleteFiles(post.attachments);
        }
        const data = await this._postRepo.findOneAndDelete({
            filter: {
                _id: postId,
                createdBy: req.user._id,
            },
        });
        return {
            status: 200,
            message: "post deleted successfully",
            data,
        };
    });
    getSinglePost = (0, success_responce_1.successResponse)(async (req, res, next) => {
        const { postId } = req.params;
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        }
        const post = await this._postRepo.findOne({
            filter: {
                _id: postId,
            },
        });
        if (!post) {
            throw new globalErrorHandling_1.AppError("post not found", 404);
        }
        return {
            status: 200,
            data: post,
        };
    });
    getPostswithcomments = (0, success_responce_1.successResponse)(async (req, res, next) => {
        if (!req.user) {
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        }
        const posts = await this._postRepo.find({
            filter: {
                $or: [
                    { availability: post_enum_1.AvailabilityEnum.public },
                    { availability: post_enum_1.AvailabilityEnum.onlyMe, createdBy: req.user._id },
                    { availability: post_enum_1.AvailabilityEnum.friends, createdBy: { $in: [...(req.user.friends || []), req.user._id] } },
                    { tags: { $in: [req.user._id] } }
                ]
            },
            options: {
                populate: [
                    {
                        path: "comments",
                        match: { commentId: { $exists: false } }
                    }
                ]
            }
        });
        // let docs = []
        // for (const post of posts) {
        //   const comments = await this._CommentRepo.find({
        //     filter: {
        //       postId: post._id,
        //       commentId: { $exists: false }
        //     }
        //   })
        //   // post.comments = comments
        //   docs.push({ ...post.toObject(), comments })
        // }
        return {
            data: posts,
            statusCode: 200
        };
    });
}
exports.default = new PostService();
