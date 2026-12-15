"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.successResponse = void 0;
const successResponse = (fn) => {
    return async (req, res, next) => {
        const { message = "done", data = undefined, statusCode = 200 } = await fn(req, res, next);
        if (res.headersSent)
            return;
        return res.status(statusCode).json({ message, data });
    };
};
exports.successResponse = successResponse;
// import { Response } from "express";
// interface SuccessResponseParams {
//     res: Response;
//     statusCode?: number;
//     message?: string;
//     data?: any;
// }
// export const success_response = ({
//     res,
//     statusCode,
//     message = "Done",
//     data = undefined
// }: SuccessResponseParams) => {
//     return res.status(statusCode || 200).json({ message, data });
// };
