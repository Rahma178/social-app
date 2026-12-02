
import type { NextFunction, Request, Response } from "express";
import { successResponse } from "../../common/utilitis/success.responce";
import { AppError } from "../../common/utilitis/globalErrorHandling";
import commentRepository from "../../DB/repository/comment.repository";
import postRepository from "../../DB/repository/post.repository";

class CommentService {
  private _commentRepo = commentRepository;
  private _postRepo = postRepository;


  createComment = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      const { content } = req.body;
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
        throw new AppError("Post not found", 404);
      }

      const comment = await this._commentRepo.create({
        content,
        postId: post._id,
        createdBy: req.user._id,
      });

      if (!comment) {
        throw new AppError("Failed to create comment", 400);
      }

      return {
        status: 201,
        data: comment,
      };
    }
  );



  // Get Post Comments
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
        filter: { _id: comment.postId },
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




  
}

export default new CommentService();
