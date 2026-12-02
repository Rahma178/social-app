
import mongoose, { Types } from "mongoose";

export interface IComment {
  content: string;
  createdBy: Types.ObjectId;
  postId: Types.ObjectId;
}

const CommentScheme = new mongoose.Schema<IComment>(
  {
    content: {
      type: String,
      trim: true,
      required: true,
    },
    createdBy: {
      type: Types.ObjectId,
      ref: "User",
      required: true,
    },
    postId: {
      type: Types.ObjectId,
      ref: "Post",
      required: true,
    },
  },
  {
    timestamps: true,
    strictQuery: true,
  }
);

const commentModel = mongoose.models.Comment || mongoose.model<IComment>("Comment", CommentScheme);

export default commentModel;
