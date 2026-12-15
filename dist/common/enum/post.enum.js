"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.NotificationTypeEnum = exports.onModelEnum = exports.AvailabilityEnum = exports.AllowEnum = void 0;
var AllowEnum;
(function (AllowEnum) {
    AllowEnum["allow"] = "allow";
    AllowEnum["deny"] = "deny";
})(AllowEnum || (exports.AllowEnum = AllowEnum = {}));
var AvailabilityEnum;
(function (AvailabilityEnum) {
    AvailabilityEnum["public"] = "public";
    AvailabilityEnum["friends"] = "friends";
    AvailabilityEnum["onlyMe"] = "onlyMe";
})(AvailabilityEnum || (exports.AvailabilityEnum = AvailabilityEnum = {}));
var onModelEnum;
(function (onModelEnum) {
    onModelEnum["Post"] = "Post";
    onModelEnum["Comment"] = "Comment";
})(onModelEnum || (exports.onModelEnum = onModelEnum = {}));
var NotificationTypeEnum;
(function (NotificationTypeEnum) {
    NotificationTypeEnum["like"] = "like";
    NotificationTypeEnum["comment"] = "comment";
    NotificationTypeEnum["reply"] = "reply";
    NotificationTypeEnum["tag"] = "tag";
    NotificationTypeEnum["follow"] = "follow";
})(NotificationTypeEnum || (exports.NotificationTypeEnum = NotificationTypeEnum = {}));
