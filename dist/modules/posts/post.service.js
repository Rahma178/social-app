"use strict";
// import { randomUUID } from "crypto";
// import type { NextFunction, Request, Response } from "express";
// import type { Types } from "mongoose";
// import { redisService } from "../../DB/redis.connection";
// import { UserRepository } from "../../DB/repository/user.repository";
// import { successResponse } from "../../common/utilitis/success.responce";
// import { AppError } from "../../common/utilitis/globalErrorHandling";
// import postRepository from "../../DB/repository/post.repository";
// import { S3Service } from "../../common/service/s3.service";
// import notificationService from "../../common/service/notification.service";
Object.defineProperty(exports, "__esModule", { value: true });
// class PostService {
//   private _userRepo = new UserRepository();
//   private _postRepo = postRepository;
//   private s3Service = new S3Service();
//   createPost = successResponse(
//     async (req: Request, res: Response, next: NextFunction) => {
//       const { content, allowComment, availability, tags } = req.body;
//       let fcmTokens: string[] = [];
//       let mentions: Types.ObjectId[] = [];
//       if (tags?.length) {
//         const users = await this._userRepo.find({
//           filter: {
//             _id: { $in: tags },
//           },
//         });
//         if (users.length !== tags.length) {
//           throw new AppError("some of id tags not exist", 400);
//         }
//         for (const user of users) {
//           if (user._id.toString() === req.user._id.toString())
//             throw new AppError("you can not tag to your self", 400);
//           const tokens = await redisService.getFCMs(user._id);
//           fcmTokens.push(...tokens);
//           mentions.push(user._id);
//         }
//       }
//       const folderId = randomUUID();
//       let keys: string[] = [];
//       if (req.files?.length) {
//         keys = (await this.s3Service.uploadFiles({
//           files: req.files as Express.Multer.File[],
//           path: `users/${req.user._id}/posts/${folderId}`,
//         })) as string[];
//       }
//       const post = await this._postRepo.create({
//         content,
//         allowComment,
//         availability,
//         tags: mentions,
//         createdBy: req.user._id,
//         folderId,
//         attachments: keys,
//       });
//       if (!post) {
//         await this.s3Service.deleteFiles(keys);
//         throw new AppError("fail to create post", 400);
//       }
//       if (fcmTokens?.length) {
//         await notificationService.sendNotifications({
//           tokens: fcmTokens,
//           data: {
//             title: `${req.user.fname} tag you in post`,
//             body: "you have new tag in post",
//           },
//         });
//       }
//       return post;
//     }
//   );
// }
// export default new PostService();
