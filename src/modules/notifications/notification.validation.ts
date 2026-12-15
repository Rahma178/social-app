import { z } from "zod";
import { generalRules } from "../../common/utilitis/generalRules";

export const notificationIdSchema = {
  params: z.strictObject({
    notificationId: generalRules.id,
  }),
};