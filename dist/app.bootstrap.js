"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.bootstrap = void 0;
const config_service_1 = require("./config/config.service");
const express_1 = __importDefault(require("express"));
const cors_1 = __importDefault(require("cors"));
const helmet_1 = __importDefault(require("helmet"));
const express_rate_limit_1 = require("express-rate-limit");
const globalErrorHandling_1 = require("./common/utilitis/globalErrorHandling");
const auth_controller_1 = __importDefault(require("./modules/auth/auth.controller"));
const connectionDB_1 = __importDefault(require("./DB/connectionDB"));
const redis_connection_1 = __importDefault(require("./DB/redis.connection"));
const user_controller_1 = __importDefault(require("./modules/users/user.controller"));
const success_res_middleware_1 = require("./common/middleware/success.res.middleware");
const s3_service_1 = require("./common/service/s3.service");
const promises_1 = require("stream/promises");
const notification_service_1 = __importDefault(require("./common/service/notification.service"));
const post_controller_1 = __importDefault(require("./modules/posts/post.controller"));
const app = (0, express_1.default)();
const port = config_service_1.PORT;
const limiter = (0, express_rate_limit_1.rateLimit)({
    windowMs: 60 * 5 * 1000,
    limit: 20,
    message: {
        success: false,
        message: "Too Many Request...",
    },
});
const bootstrap = async () => {
    app.use(express_1.default.json(), (0, cors_1.default)(), (0, helmet_1.default)(), limiter);
    await (0, connectionDB_1.default)();
    await redis_connection_1.default.connect();
    app.get('/', (req, res, next) => {
        res.status(200).json({ message: "hello on my app" });
    });
    app.post('/send-notification', async (req, res, next) => {
        console.log(req.body);
        await notification_service_1.default.sendNotification({
            token: req.body.token,
            data: {
                title: "hi hi hi ",
                body: "hi tany ya negm"
            }
        });
    });
    // app.use(success_response);
    app.use("/auth", auth_controller_1.default);
    app.use("/user", user_controller_1.default);
    app.use("/posts", post_controller_1.default);
    app.get("/upload", async (req, res, next) => {
        const { folderName } = req.query;
        const { Contents } = await new s3_service_1.S3Service().getFiles(folderName);
        const data = Contents?.map((file) => {
            return { key: file.Key };
        });
        res.status(200).json({ data });
    });
    app.get("/upload/pre-signed/*path", async (req, res, next) => {
        const { path } = req.params;
        const Key = path.join("/");
        const download = typeof req.query.download === "string" ? req.query.download : undefined;
        const url = await new s3_service_1.S3Service().getPreSignedUrl({ Key, download });
        res.status(200).json({ url });
    });
    app.get("/upload/*path", async (req, res, next) => {
        const { path } = req.params;
        const Key = path.join("/");
        const { download } = req.query;
        const result = await new s3_service_1.S3Service().getFile(Key);
        const stream = result.Body;
        res.setHeader("Content-type", result.ContentType);
        res.setHeader("cross-origin-resource-policy", "cross-origin");
        if (download && download == "true") {
            res.setHeader("Content-Disposition", `attachment; filename="${path.pop()}"`);
        }
        (0, promises_1.pipeline)(stream, res);
    });
    app.use("/*demo", (req, res, next) => {
        throw new globalErrorHandling_1.AppError(`Url:${req.originalUrl} with method:${req.method} not found`, 404);
    });
    app.use(success_res_middleware_1.default_success);
    app.use(globalErrorHandling_1.GlobalErrorHandling);
    app.listen(port, () => console.log(`Example app listening on port ${port}!`));
};
exports.bootstrap = bootstrap;
exports.default = exports.bootstrap;
