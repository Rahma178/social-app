import mongoose, { Types, type HydratedDocument } from "mongoose";
import { onModelEnum } from "../../common/enum/post.enum";

export interface IComment {
  content: string;
  attachments: string[];
  folderId: string;
  createdBy: Types.ObjectId;
  refId: Types.ObjectId
  commentId: Types.ObjectId
  onModel: onModelEnum;

  tags?: Types.ObjectId[];
  likes?: Types.ObjectId[];
  createdAt?: Date;
  updatedAt?: Date;
}

const commentSchema = new mongoose.Schema<IComment>({
  content: { type: String, trim: true, required: function () { return !this.attachments?.length; } },
  attachments: [String],
  folderId: { type: String, trim: true, required: true },
  createdBy: { type: Types.ObjectId, ref: "User", required: true },
  refId: { type: Types.ObjectId, refPath: "onModel", required: true },
  commentId: { type: Types.ObjectId, refPath: "onModel", required: true },
  onModel: { type: String, enum: Object.values(onModelEnum), required: true },
  tags: [{ type: Types.ObjectId, ref: "User" }],
  likes: [{ type: Types.ObjectId, ref: "User" }]
}, {
  timestamps: true,
  strictQuery: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

commentSchema.virtual("replies", {
  ref: "Comment",
  localField: "_id",
  foreignField: "refId"
});

export const CommentModel = mongoose.models.Comment || mongoose.model<IComment>("Comment", commentSchema);
export default CommentModel;




// import mongoose, { Types } from "mongoose";

// export interface IComment {
//   content: string;
//   createdBy: Types.ObjectId;
//   postId: Types.ObjectId;
// }

// const CommentScheme = new mongoose.Schema<IComment>(
//   {
//     content: {
//       type: String,
//       trim: true,
//       required: true,
//     },
//     createdBy: {
//       type: Types.ObjectId,
//       ref: "User",
//       required: true,
//     },
//     postId: {
//       type: Types.ObjectId,
//       ref: "Post",
//       required: true,
//     },
//   },
//   {
//     timestamps: true,
//     strictQuery: true,
//   }
// );

// const commentModel =
//   mongoose.models.Comment ||
//   mongoose.model<IComment>("Comment", CommentScheme);

// export default commentModel;
