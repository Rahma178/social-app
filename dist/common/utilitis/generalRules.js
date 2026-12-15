"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generalRules = void 0;
const mongoose_1 = require("mongoose");
const zod_1 = __importDefault(require("zod"));
exports.generalRules = {
    id: zod_1.default.string().refine((value) => {
        return mongoose_1.Types.ObjectId.isValid(value) ? true : false;
    }),
    file: zod_1.default.object({
        fieldname: zod_1.default.string(),
        originalname: zod_1.default.string(),
        encoding: zod_1.default.string(),
        mimetype: zod_1.default.string(),
        destination: zod_1.default.string().optional(),
        filename: zod_1.default.string().optional(),
        path: zod_1.default.string().optional(),
        size: zod_1.default.number(),
    }),
    email: zod_1.default.string().email(),
    password: zod_1.default.string(),
    token: zod_1.default.object({
        authorization: zod_1.default.string(),
        connection: zod_1.default.string(),
        "accept-encoding": zod_1.default.string(),
        accept: zod_1.default.string(),
        host: zod_1.default.string(),
        "user-agent": zod_1.default.string(),
        "content-length": zod_1.default.string(),
        "postman-token": zod_1.default.string(),
        "cache-control": zod_1.default.string(),
    }),
};
