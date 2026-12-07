import mongoose, { Types, type HydratedDocument } from "mongoose";
import { NotificationTypeEnum } from "../../common/enum/post.enum";

export interface INotification {
  recipientId: Types.ObjectId;
  senderId: Types.ObjectId;
  type: NotificationTypeEnum;
  targetId: Types.ObjectId;
  isRead: boolean;

  createdAt?: Date;
  updatedAt?: Date;
}

const notificationSchema = new mongoose.Schema<INotification>(
  {
    recipientId: { type: Types.ObjectId, ref: "User", required: true, index: true },
    senderId: { type: Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: Object.values(NotificationTypeEnum), required: true },
    targetId: { type: Types.ObjectId, required: true },
    isRead: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    strictQuery: true,
  }
);

export const NotificationModel =mongoose.models.Notification ||mongoose.model<INotification>("Notification", notificationSchema);

// export type HNotificationDoc = HydratedDocument<INotification>;
export default NotificationModel;