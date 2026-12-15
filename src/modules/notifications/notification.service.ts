import type { NextFunction, Request, Response } from "express";
import { Types } from "mongoose";
import { successResponse } from "../../common/utilitis/success.responce";
import { AppError } from "../../common/utilitis/globalErrorHandling";
import notificationRepository from "../../DB/repository/notification.repository";

class NotificationsService {
  private readonly _model = notificationRepository.model;

  getMyNotifications = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) throw new AppError("Unauthorized", 401);

      const recipientId = req.user._id;

      const [notifications, unreadCount] = await Promise.all([
        this._model.find({ recipientId }).sort({ createdAt: -1 }),
        this._model.countDocuments({ recipientId, isRead: false }),
      ]);

      return {
        status: 200,
        data: { unreadCount, notifications },
      };
    }
  );

  markAsRead = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) throw new AppError("Unauthorized", 401);

      const { notificationId } = req.params as { notificationId: string };

      const notification = await this._model.findOneAndUpdate(
        { _id: new Types.ObjectId(notificationId), recipientId: req.user._id },
        { isRead: true },
        { new: true }
      );

      if (!notification) {
        throw new AppError("Notification not found", 404);
      }

      return { status: 200, data: notification };
    }
  );

  markAllAsRead = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) throw new AppError("Unauthorized", 401);

      const result = await this._model.updateMany(
        { recipientId: req.user._id, isRead: false },
        { isRead: true }
      );

      return {
        status: 200,
        message: "All notifications marked as read",
        data: { modifiedCount: result.modifiedCount },
      };
    }
  );

  deleteNotification = successResponse(
    async (req: Request, res: Response, next: NextFunction) => {
      if (!req.user) throw new AppError("Unauthorized", 401);

      const { notificationId } = req.params as { notificationId: string };

      const notification = await this._model.findOneAndDelete({
        _id: new Types.ObjectId(notificationId),
        recipientId: req.user._id,
      });

      if (!notification) {
        throw new AppError("Notification not found", 404);
      }

      return { status: 200, message: "Notification deleted successfully" };
    }
  );
}

export default new NotificationsService();