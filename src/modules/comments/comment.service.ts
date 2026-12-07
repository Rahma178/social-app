
import type { NextFunction, Request, Response } from "express";
import { successResponse } from "../../common/utilitis/success.responce";
import { AppError } from "../../common/utilitis/globalErrorHandling";
import commentRepository from "../../DB/repository/comment.repository";
import postRepository from "../../DB/repository/post.repository";
import { PostAvailability } from "../../common/utilitis/post.utils";
import { AllowEnum, NotificationTypeEnum, onModelEnum } from "../../common/enum/post.enum";
import { Types } from "mongoose";
import { randomUUID } from 'node:crypto';
import notificationService from "../../common/service/notification.service";
import  {UserRepository}  from "../../DB/repository/user.repository";
import  RedisService  from "../../DB/redis.connection";
import  {S3Service}  from "../../common/service/s3.service";
import notificationRepository from "../../DB/repository/notification.repository";

class CommentService {
  private readonly _commentRepo = commentRepository;
  private readonly  _postRepo = postRepository;
  private readonly  _userRepo = new UserRepository();
  private s3Service = new S3Service();
  private readonly _notificationRepo = notificationRepository;


  createComment = successResponse(
  async (req: Request, res: Response, next: NextFunction) => {
    let { content, tags, postId } = req.body;

    if (!req.user) {
    throw new AppError("Unauthorized", 401);}

    const post = await this._postRepo.findOne({
      filter: {
        _id: new Types.ObjectId(postId),
        $or: [...PostAvailability(req)],
        allowComment: AllowEnum.allow,
      },
    });

    if (!post) throw new AppError("post not found or you can not comment on this post", 404);

    let mentions = [];
    let fcmTokens = [];

    if (tags?.length) {
      const users = await this._userRepo.find({
        filter: {
          _id: { $in: tags.map((id: string) => new Types.ObjectId(id)) },
        },
      });

      if (users.length !== tags.length) {
        throw new AppError("some of tag id not exist");
      }

      for (const user of users) {
        if (req.user._id.toString() == user._id.toString()) {
          throw new AppError("you can not tag yourself");
        }
        mentions.push(user._id);
        const tokens = await RedisService.getFCMs(user._id);
        fcmTokens.push(...tokens);
      }
    }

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
      throw new AppError("fila to create", 500);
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
  await this._notificationRepo.create({
    recipientId: userId,
    senderId: req.user._id,
    type: NotificationTypeEnum.tag,
    targetId: Comment._id,
  });
}

if (post.createdBy.toString() !== req.user._id.toString()) {
  await this._notificationRepo.create({
    recipientId: post.createdBy,
    senderId: req.user._id,
    type: NotificationTypeEnum.comment,
    targetId: Comment._id,
  });
}

    return Comment;
  }
);

  
  getPostComments = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const postId = req.params.postId;

if (typeof postId !== "string") {
  throw new AppError("Invalid postId", 400);
}

      const post = await this._postRepo.findOne({
        filter: { _id: postId },
      });

      if (!post) {
        throw new AppError("Post not found", 404);
      }

      const comments = await this._commentRepo.find({
        filter: { postId },
      });

      return {
        status: 200,
        data: comments,
      };
    }
  );


  // Get Single Comment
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
  )



  // Update Comment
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
  )



  // Delete Comment
  deleteComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { commentId } = req.params;

      if (!req.user) {
        throw new AppError("Unauthorized", 401);
      }

      const comment = await this._commentRepo.findOne({
        filter: { _id: commentId },
      });

      if (!comment) {
        throw new AppError("Comment not found", 404);
      }

      const post = await this._postRepo.findOne({
        filter: { _id: comment.refId },
      });

      if (!post) {
        throw new AppError("Post not found", 404);
      }

      const isCommentOwner =
        comment.createdBy.toString() === req.user._id.toString();

      const isPostOwner =
        post.createdBy.toString() === req.user._id.toString();

      if (!isCommentOwner && !isPostOwner) {
        throw new AppError("You are not authorized to delete this comment", 403);
      }

      const deletedComment = await this._commentRepo.findOneAndDelete({
        filter: { _id: commentId },
      });

      return {
        status: 200,
        data: deletedComment,
        message: "Comment deleted successfully",
      };
    }
  )


  
// createReplyComment 
 createReplyComment = successResponse(
  async (req: Request, res: Response, next: NextFunction) => {
    let { content, tags, postId } = req.body;
    if (!req.user) {
    throw new AppError("Unauthorized", 401);}
    const { commentId } = req.params as { commentId: string };

    const comment = await this._commentRepo.findOne({
      filter: {
        _id: new Types.ObjectId(commentId),
      },
      options: {
        populate: [
          {
            path: "postId",
            match: {
              _id: new Types.ObjectId(postId),
              $or: [...PostAvailability(req)],
              allowComment: AllowEnum.allow,
            },
          },
        ],
      },
    });

    if (!comment?.refId) throw new AppError("comment not found or invalid post", 404);

    let mentions: Types.ObjectId[] = [];
    let fcmTokens: string[] = [];
    if (tags?.length) {
    }

    const folderId = randomUUID();
    let urls: string[] = [];
    if (req.files?.length) {
      urls = (await this.s3Service.uploadFiles({
        files: req.files as Express.Multer.File[],
        path: `users/${req.user._id}/posts/${(comment.refId as any).folderId}/comments/${folderId}`,
      })) as string[];
    }

    const Comment = await this._commentRepo.create({
      content,
      tags: mentions,
      folderId,
      attachments: urls,
      createdBy: req.user._id,
      refId: comment._id,
      onModel: onModelEnum.Comment,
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

    return {
      data: comment,
      statusCode: 201,
    };
  }
)
  
}

export default new CommentService();
