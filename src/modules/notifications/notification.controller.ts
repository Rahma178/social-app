import { Router } from "express";
import NS from "./notification.service";
import * as NV from "./notification.validation";
import { authentication } from "../../common/middleware/authentication";
import { Validation } from "../../common/middleware/valodation";

const notificationRouter = Router();

notificationRouter.get("/", authentication, NS.getMyNotifications);

notificationRouter.patch("/read-all", authentication, NS.markAllAsRead);

notificationRouter.patch(
  "/:notificationId/read",
  authentication,
  Validation(NV.notificationIdSchema),
  NS.markAsRead
);

notificationRouter.delete(
  "/:notificationId",
  authentication,
  Validation(NV.notificationIdSchema),
  NS.deleteNotification
);

export default notificationRouter;
