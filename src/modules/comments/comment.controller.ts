
import { Router } from "express";
import CS from "./comment.service";
import * as CV from "./comment.validation";
import { authentication } from "../../common/middleware/authentication";
import { Validation } from "../../common/middleware/valodation";

const commentRouter = Router();

commentRouter.post(
  "/:postId",
  authentication,
  Validation(CV.createCommentSchema),
  CS.createComment
);

commentRouter.post(
  "/:commentId/reply",
  authentication,
  Validation(CV.createCommentSchema),
  CS.createReplyComment
);

commentRouter.get(
  "/post/:postId",
  authentication,
  Validation(CV.getPostCommentsSchema),
  CS.getPostComments
);
 
commentRouter.get(
  "/:commentId",
  authentication,
  Validation(CV.getSingleCommentSchema),
  CS.getSingleComment
);

commentRouter.patch(
  "/:commentId",
  authentication,
  Validation(CV.updateCommentSchema),
  CS.updateComment
);

commentRouter.delete(
  "/:commentId",
  authentication,
  Validation(CV.getSingleCommentSchema),
  CS.deleteComment
);

export default commentRouter;
