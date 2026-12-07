import { randomUUID } from "crypto";
import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import  RedisService  from "../../DB/redis.connection";
import { UserRepository } from "../../DB/repository/user.repository";
import { successResponse } from "../../common/utilitis/success.responce";
import { AppError } from "../../common/utilitis/globalErrorHandling";
import postRepository from "../../DB/repository/post.repository";
import { S3Service } from "../../common/service/s3.service";
import notificationService from "../../common/service/notification.service";
import { AvailabilityEnum } from "../../common/enum/post.enum";

class PostService {
  private _userRepo = new UserRepository();
  private _postRepo = postRepository;
  private s3Service = new S3Service();
  

  createPost = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { content, allowComment, availability, tags } = req.body;

      if (!req.user) {
    throw new AppError("Unauthorized", 401);
  }

      let fcmTokens: string[] = [];
      let mentions: Types.ObjectId[] = [];

      if (tags?.length) {
        const users = await this._userRepo.find({
          filter: {
            _id: { $in: tags },
          },
        });
        if (users.length != tags.length) {
          throw new AppError("some of id tags not exist");
        }
        for (const user of users) {
          if (user._id.toString() == req.user._id.toString()) throw new AppError("you can not tag to your self");
          const tokens = await RedisService.getFCMs(user._id);
          fcmTokens.push(...tokens);
          mentions.push(user._id);
        }
      
      }


      
      const folderId = randomUUID();
      let keys: string[] = [];

      if (req.files?.length) {
        keys = (await this.s3Service.uploadFiles({
          files: req.files as Express.Multer.File[],
          path: `users/${req.user._id}/posts/${folderId}`,
        })) as string[];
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
        throw new AppError("fail to create post", 400);
      }

      if (fcmTokens?.length) {
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data: {
            title: `${req.user.fName} tag you in post`,
            body: "you have new tag in post",
          },
        });
      }

      return post;
    }
  );


  updatePost = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const {
        content,
        allowComment,
        availability,
        tags,
        removeTags,
        removeFiles,
      } = req.body;
      const { postId } = req.params;

      if (!req.user) {
        throw new AppError("unAuthorized", 401);
      }

      const post = await this._postRepo.findOne({
        filter: {
          _id: postId,
          createdBy: req.user._id,
        },
      });

      if (!post) throw new AppError("post not found or unAuthorized");

      if (removeFiles?.length) {
        const invalidFiles = removeFiles.filter((file: string) => {
          return !post?.attachments?.includes(file);
        });

        if (invalidFiles.length) {
          throw new AppError("some of removeFiles not found");
        }

        await this.s3Service.deleteFiles(removeFiles);
        post.attachments = post.attachments.filter(
          (key: string) => !removeFiles?.includes(key)
        );
      }

      const updatedTags = new Set(
        post.tags?.map((id) => id.toString())
      );
      removeTags?.forEach((tag: string) => {
        updatedTags.delete(tag);
      });

      let fcmTokens: string[] = [];
      if (tags?.length) {
        const users = await this._userRepo.find({
          filter: {
            _id: { $in: tags },
          },
        });

        if (users.length !== tags.length) {
          throw new AppError("some of id tags not exist");
        }

        for (const user of users) {
          if (user._id.toString() === req.user._id.toString()) {
            throw new AppError("you can not tag to your self");
          }
          const tokens = await RedisService.getFCMs(user._id);
          fcmTokens.push(...tokens);
          updatedTags.add(user._id.toString());
        }
      }

      post.tags = [...updatedTags].map((id) =>
        Types.ObjectId.createFromHexString(id)
      );

      if (req.files?.length) {
        const keys = (await this.s3Service.uploadFiles({
          files: req.files as Express.Multer.File[],
          path: `users/${req.user._id}/posts/${post.folderId}`,
        })) as string[];

        post.attachments = [...(post.attachments || []), ...keys];
      }

      if (content !== undefined) post.content = content;
      if (allowComment !== undefined) post.allowComment = allowComment;
      if (availability !== undefined) post.availability = availability;

      await post.save();

      if (fcmTokens?.length) {
        await notificationService.sendNotifications({
          tokens: fcmTokens,
          data: {
            title: `${req.user.fName} tag you in post`,
            body: "you have new tag in post",
          },
        });
      }
      await post.save()
      return {
        data: post
      }
    }
  )


  getPosts = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      let { page, limit } = req.query as { page: string; limit: string };

      if (!req.user) {
        throw new AppError("unAuthorized", 401);
      }

      let pageNumber = Number(page) || 1;
      let limitNumber = Number(limit) || 5;

      if (pageNumber < 0) pageNumber = 1;
      if (limitNumber < 0) limitNumber = 5;

      const skip = (pageNumber - 1) * limitNumber;

      const posts = await this._postRepo.find({
        filter: {
          $or: [
            { availability: AvailabilityEnum.public },
            { availability: AvailabilityEnum.onlyMe, createdBy: req.user._id },
            {
              availability: AvailabilityEnum.friends,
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
    }
  )


  likePost = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      let { postId } = req.params;

      const post = await this._postRepo.findOne({
        filter: {
          _id: postId,
        },
      });
      
      if (!req.user) {
    throw new AppError("Unauthorized", 401);
}

const userId = req.user._id;


      if (!post) throw new AppError("post not found", 404);

      const isLiked = post.likes?.some(
        (id) => id.toString() === userId.toString()
      );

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
    }
  );




deletePost = successResponse(
  async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params;

    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
        createdBy: req.user._id,
      },
    });

    if (!post) {
      throw new AppError("post not found or unauthorized", 404);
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
  }
);



getSinglePost = successResponse(
  async (req: Request, res: Response, next: NextFunction) => {
    const { postId } = req.params;

    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }

    const post = await this._postRepo.findOne({
      filter: {
        _id: postId,
      },
    });

    if (!post) {
      throw new AppError("post not found", 404);
    }

    return {
      status: 200,
      data: post,
    };
  }
);


getPostswithcomments = successResponse(
  async (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      throw new AppError("Unauthorized", 401);
    }
    const posts = await this._postRepo.find({
      filter: {
        $or: [
          { availability: AvailabilityEnum.public },
          { availability: AvailabilityEnum.onlyMe, createdBy: req.user._id },
          { availability: AvailabilityEnum.friends, createdBy: { $in: [...(req.user.friends || []), req.user._id] } },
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
  }
);

} 

export default new PostService();