import type { NextFunction, Request, Response } from "express";
import { successResponse } from "../../common/utilitis/success.responce";
import { AppError } from "../../common/utilitis/globalErrorHandling";
import commentRepository from "../../DB/repository/comment.repository";
import postRepository from "../../DB/repository/post.repository";
import { PostAvailability } from "../../common/utilitis/post.utils";
import { AllowEnum, NotificationTypeEnum, onModelEnum } from "../../common/enum/post.enum";
import { Types } from "mongoose";
import { randomUUID } from "node:crypto";
import notificationService from "../../common/service/notification.service";
import { UserRepository } from "../../DB/repository/user.repository";
import RedisService from "../../DB/redis.connection";
import { S3Service } from "../../common/service/s3.service";
import notificationRepository from "../../DB/repository/notification.repository";

class CommentService {
  private readonly _commentRepo = commentRepository;
  private readonly _postRepo = postRepository;
  private readonly _userRepo = new UserRepository();
  private s3Service = new S3Service();
  private readonly _notificationRepo = notificationRepository;


  private async getRootPost(comment: any) {
    let current = comment;
    while (current.onModel === onModelEnum.Comment) {
      current = await this._commentRepo.findOne({ filter: { _id: current.refId } });
      if (!current) return null;
    }
    return this._postRepo.findOne({ filter: { _id: current.refId } });
  }

  private async resolveMentions(tags: string[] | undefined, senderId: Types.ObjectId) {
    const mentions: Types.ObjectId[] = [];
    const fcmTokens: string[] = [];

    if (!tags?.length) return { mentions, fcmTokens };

    const users = await this._userRepo.find({
      filter: { _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) } },
    });

    if (users.length !== tags.length) {
      throw new AppError("some of tag id not exist", 404);
    }

    for (const user of users) {
      if (senderId.toString() === user._id.toString()) {
        throw new AppError("you can not tag yourself", 400);
      }
      mentions.push(user._id);
      const tokens = await RedisService.getFCMs(user._id);
      fcmTokens.push(...tokens);
    }

    return { mentions, fcmTokens };
  }

  private async notify(
    recipientId: any,
    senderId: any,
    type: NotificationTypeEnum,
    targetId: any
  ) {
    if (recipientId.toString() === senderId.toString()) return;
    await this._notificationRepo.create({ recipientId, senderId, type, targetId });
  }


  createComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) throw new AppError("Unauthorized", 401);

      const { content, tags } = req.body;
      const { postId } = req.params as { postId: string };

      const post = await this._postRepo.findOne({
        filter: {
          _id: new Types.ObjectId(postId),
          $or: [...PostAvailability(req)],
          allowComment: AllowEnum.allow,
        },
      });

      if (!post) {
        throw new AppError("post not found or you can not comment on this post", 404);
      }

      const { mentions, fcmTokens } = await this.resolveMentions(tags, req.user._id);

      const folderId = randomUUID();
      let urls: string[] = [];

      if (req.files?.length) {
        urls = (await this.s3Service.uploadFiles({
          files: req.files as Express.Multer.File[],
          path: `users/${req.user._id}/posts/${post.folderId}/comments/${folderId}`,
        })) as string[];
      }

      const Comment = await this._commentRepo.create({
        content,
        tags: mentions,
        folderId,
        attachments: urls,
        createdBy: req.user._id,
        refId: post._id,
        onModel: onModelEnum.Post,
      });

      if (!Comment) {
        await this.s3Service.deleteFiles(urls);
        throw new AppError("failed to create comment", 500);
      }

      if (fcmTokens.length) {
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data: {
            title: "you have new tag on Comment ",
            body: "new mention",
          },
        });
      }

      // Notifications: كل واحد اتعمله tag
      for (const userId of mentions) {
        await this.notify(userId, req.user._id, NotificationTypeEnum.tag, Comment._id);
      }

      // Notification: صاحب البوست (لو مش هو اللي كومنت)
      // ولو هو نفسه متاج، مش هيتكرر له إشعار
      const postOwnerAlreadyTagged = mentions.some(
        (id) => id.toString() === post.createdBy.toString()
      );
      if (!postOwnerAlreadyTagged) {
        await this.notify(
          post.createdBy,
          req.user._id,
          NotificationTypeEnum.comment,
          Comment._id
        );
      }

      return Comment;
    }
  );


  getPostComments = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { postId } = req.params as { postId: string };

      const post = await this._postRepo.findOne({
        filter: { _id: postId },
      });

      if (!post) {
        throw new AppError("Post not found", 404);
      }

      const comments = await this._commentRepo.find({
        filter: { refId: postId, onModel: onModelEnum.Post },
      });

      const replies = await this._commentRepo.find({
        filter: {
          refId: { $in: comments.map((c: any) => c._id) },
          onModel: onModelEnum.Comment,
        },
      });

      const data = comments.map((c: any) => ({
        ...(c.toObject ? c.toObject() : c),
        replies: replies.filter(
          (r: any) => r.refId.toString() === c._id.toString()
        ),
      }));

      return {
        status: 200,
        data,
      };
    }
  );


  getSingleComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { commentId } = req.params;

      const comment = await this._commentRepo.findOne({
        filter: { _id: commentId },
      });

      if (!comment) {
        throw new AppError("Comment not found", 404);
      }

      return {
        status: 200,
        data: comment,
      };
    }
  );


  updateComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { commentId } = req.params;
      const { content } = req.body;

      if (!req.user) {
        throw new AppError("Unauthorized", 401);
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
        throw new AppError("Comment not found or unauthorized", 404);
      }

      return {
        status: 200,
        data: comment,
      };
    }
  );


  deleteComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { commentId } = req.params as { commentId: string };

      if (!req.user) {
        throw new AppError("Unauthorized", 401);
      }

      const comment = await this._commentRepo.findOne({
        filter: { _id: commentId },
      });

      if (!comment) {
        throw new AppError("Comment not found", 404);
      }

      const post = await this.getRootPost(comment);

      if (!post) {
        throw new AppError("Post not found", 404);
      }

      const isCommentOwner =
        comment.createdBy.toString() === req.user._id.toString();
      const isPostOwner = post.createdBy.toString() === req.user._id.toString();

      if (!isCommentOwner && !isPostOwner) {
        throw new AppError("You are not authorized to delete this comment", 403);
      }

      const ids: Types.ObjectId[] = [comment._id];
      let level: Types.ObjectId[] = [comment._id];

      while (level.length) {
        const children = await this._commentRepo.find({
          filter: { refId: { $in: level }, onModel: onModelEnum.Comment },
        });
        level = children.map((c: any) => c._id);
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
    }
  );


  createReplyComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) throw new AppError("Unauthorized", 401);

      const { content, tags } = req.body;
      const { commentId } = req.params as { commentId: string };

      const parent = await this._commentRepo.findOne({
        filter: { _id: new Types.ObjectId(commentId) },
      });

      if (!parent) throw new AppError("comment not found", 404);

      const rootPost = await this.getRootPost(parent);
      if (!rootPost) throw new AppError("post not found", 404);

      const post = await this._postRepo.findOne({
        filter: {
          _id: rootPost._id,
          $or: [...PostAvailability(req)],
          allowComment: AllowEnum.allow,
        },
      });

      if (!post) {
        throw new AppError("post not found or you can not comment on this post", 404);
      }

      const { mentions, fcmTokens } = await this.resolveMentions(tags, req.user._id);

      const folderId = randomUUID();
      let urls: string[] = [];

      if (req.files?.length) {
        urls = (await this.s3Service.uploadFiles({
          files: req.files as Express.Multer.File[],
          path: `users/${req.user._id}/posts/${post.folderId}/comments/${folderId}`,
        })) as string[];
      }

      const reply = await this._commentRepo.create({
        content,
        tags: mentions,
        folderId,
        attachments: urls,
        createdBy: req.user._id,
        refId: parent._id,
        onModel: onModelEnum.Comment,
      });

      if (!reply) {
        await this.s3Service.deleteFiles(urls);
        throw new AppError("failed to create reply", 500);
      }

      if (fcmTokens.length) {
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data: {
            title: "you have new tag on Comment ",
            body: "new mention",
          },
        });
      }

      for (const userId of mentions) {
        await this.notify(userId, req.user._id, NotificationTypeEnum.tag, reply._id);
      }

      const parentOwnerAlreadyTagged = mentions.some(
        (id) => id.toString() === parent.createdBy.toString()
      );
      if (!parentOwnerAlreadyTagged) {
        await this.notify(
          parent.createdBy,
          req.user._id,
          NotificationTypeEnum.reply,
          reply._id
        );
      }

      return reply;
    }
  );
}

export default new CommentService();