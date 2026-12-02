
import type { Model } from "mongoose";
import CommentModel, { IComment } from "../models/comment.model";
import { DBRepository } from "./db.repository";

class CommentRepository extends DBRepository<IComment> {
  constructor(public readonly model: Model<IComment> = CommentModel) {
    super(model);
  }
}

export default new CommentRepository();
