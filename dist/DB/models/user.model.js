"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const mongoose_1 = __importStar(require("mongoose"));
const user_enum_1 = require("../../common/enum/user.enum");
const send_email_1 = __importDefault(require("../../common/service/send.email"));
const userSchema = new mongoose_1.default.Schema({
    fName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
    lName: { type: String, trim: true, minLength: 3, maxLength: 20, required: true },
    email: { type: String, trim: true, unique: true, required: true },
    password: { type: String, trim: true, required: true },
    gender: { type: String, enum: [user_enum_1.GenderEnum.female, user_enum_1.GenderEnum.male], default: user_enum_1.GenderEnum.male },
    role: { type: String, enum: [user_enum_1.RoleEnum.user, user_enum_1.RoleEnum.admin], default: user_enum_1.RoleEnum.user },
    phone: String,
    profileImage: String,
    isConfirmed: Boolean,
    friends: [{ type: mongoose_1.Types.ObjectId, ref: "User" }],
}, {
    timestamps: true,
    strictQuery: true
});
userSchema.post("save", async function () {
    console.log("========== post save hook==========");
    const that = this;
    console.log(that.is_new); //false
    if (that.is_new) {
        await (0, send_email_1.default)({ to: this.email, subject: "sss" });
    }
});
// userSchema.pre("validate", async function () {
//     console.log("==============pre validate hook==============");
//     console.log(this);
// })
// userSchema.pre("save", async function () {
//     console.log("============== pre save hook==============");
//     console.log(this);
//     this.password = hashSync(this.password, 12);
// })
// userSchema.post("save", async function () {
//     console.log("==============post save hook==============");
//     console.log(this);
//     await sendEmail({ to: this.email, subject: "confirm email" });
// })
// userSchema.post("validate", async function () {
//     console.log("============== post validate hook==============");
//     console.log(this);
// })
const userModel = mongoose_1.default.models.User || mongoose_1.default.model("User", userSchema);
exports.default = userModel;
