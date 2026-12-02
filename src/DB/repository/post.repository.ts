import type { Model } from "mongoose";
import PostModel, { IPost } from "../models/post.model";
import { DBRepository } from "./db.repository";

class PostRepository extends DBRepository<IPost> {
  constructor(public readonly model: Model<IPost> = PostModel) {
    super(model);
  }
}

export default new PostRepository();