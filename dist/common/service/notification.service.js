"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const firebase_admin_1 = require("firebase-admin");
const messaging_1 = require("firebase-admin/messaging");
const node_fs_1 = require("node:fs");
const node_path_1 = require("node:path");
const config_service_1 = require("../../config/config.service");
class NotificationService {
    client;
    constructor() {
        const serviceAccountPath = (0, node_path_1.resolve)(config_service_1.FIREBASE_SERVICE_ACCOUNT_PATH);
        this.client = (0, firebase_admin_1.initializeApp)({
            credential: (0, firebase_admin_1.cert)(JSON.parse((0, node_fs_1.readFileSync)(serviceAccountPath, "utf-8")))
        });
    }
    async sendNotification({ token, data }) {
        return await (0, messaging_1.getMessaging)(this.client).send({
            token,
            data
        });
    }
    async sendNotifications({ tokens, data }) {
        return await (0, messaging_1.getMessaging)(this.client).sendEachForMulticast({
            tokens,
            data
        });
    }
}
exports.default = new NotificationService();
