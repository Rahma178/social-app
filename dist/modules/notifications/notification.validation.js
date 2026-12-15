"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationIdSchema = void 0;
const zod_1 = require("zod");
const generalRules_1 = require("../../common/utilitis/generalRules");
exports.notificationIdSchema = {
    params: zod_1.z.strictObject({
        notificationId: generalRules_1.generalRules.id,
    }),
};
