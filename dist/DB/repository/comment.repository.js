"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const comment_model_1 = __importDefault(require("../models/comment.model"));
const db_repository_1 = require("./db.repository");
class CommentRepository extends db_repository_1.DBRepository {
    model;
    constructor(model = comment_model_1.default) {
        super(model);
        this.model = model;
    }
}
exports.default = new CommentRepository();
