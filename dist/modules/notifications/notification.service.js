"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = require("mongoose");
const success_responce_1 = require("../../common/utilitis/success.responce");
const globalErrorHandling_1 = require("../../common/utilitis/globalErrorHandling");
const notification_repository_1 = __importDefault(require("../../DB/repository/notification.repository"));
class NotificationsService {
    _model = notification_repository_1.default.model;
    getMyNotifications = (0, success_responce_1.successResponse)(async (req, res, next) => {
        if (!req.user)
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        const recipientId = req.user._id;
        const [notifications, unreadCount] = await Promise.all([
            this._model.find({ recipientId }).sort({ createdAt: -1 }),
            this._model.countDocuments({ recipientId, isRead: false }),
        ]);
        return {
            status: 200,
            data: { unreadCount, notifications },
        };
    });
    markAsRead = (0, success_responce_1.successResponse)(async (req, res, next) => {
        if (!req.user)
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        const { notificationId } = req.params;
        const notification = await this._model.findOneAndUpdate({ _id: new mongoose_1.Types.ObjectId(notificationId), recipientId: req.user._id }, { isRead: true }, { new: true });
        if (!notification) {
            throw new globalErrorHandling_1.AppError("Notification not found", 404);
        }
        return { status: 200, data: notification };
    });
    markAllAsRead = (0, success_responce_1.successResponse)(async (req, res, next) => {
        if (!req.user)
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        const result = await this._model.updateMany({ recipientId: req.user._id, isRead: false }, { isRead: true });
        return {
            status: 200,
            message: "All notifications marked as read",
            data: { modifiedCount: result.modifiedCount },
        };
    });
    deleteNotification = (0, success_responce_1.successResponse)(async (req, res, next) => {
        if (!req.user)
            throw new globalErrorHandling_1.AppError("Unauthorized", 401);
        const { notificationId } = req.params;
        const notification = await this._model.findOneAndDelete({
            _id: new mongoose_1.Types.ObjectId(notificationId),
            recipientId: req.user._id,
        });
        if (!notification) {
            throw new globalErrorHandling_1.AppError("Notification not found", 404);
        }
        return { status: 200, message: "Notification deleted successfully" };
    });
}
exports.default = new NotificationsService();
