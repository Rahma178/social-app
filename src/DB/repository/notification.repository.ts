import type { Model } from "mongoose";
import NotificationModel, { type INotification } from "../models/notification.model";
import { DBRepository } from "./db.repository";

class NotificationRepository extends DBRepository<INotification> {
  constructor(public readonly model: Model<INotification> = NotificationModel) {
    super(model);
  }
}

export default new NotificationRepository();