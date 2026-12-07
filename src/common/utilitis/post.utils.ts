import type { Request } from "express"
import { AvailabilityEnum } from "../enum/post.enum"
import { AppError } from "./globalErrorHandling";

export const PostAvailability = (req: Request) => {
    if (!req.user) {
        throw new AppError("Unauthorized", 401);
      }
  return [
    
    { availability: AvailabilityEnum.public },
    { availability: AvailabilityEnum.onlyMe, createdBy: req.user._id },
    { availability: AvailabilityEnum.friends, createdBy: { $in: [...(req.user.friends || []), req.user._id] } },
    { tags: { $in: [req.user._id] } }
  ]
}