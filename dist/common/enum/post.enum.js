"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AvailabilityEnum = exports.AllowEnum = void 0;
var AllowEnum;
(function (AllowEnum) {
    AllowEnum["allow"] = "allow";
    AllowEnum["deny"] = "deny";
})(AllowEnum || (exports.AllowEnum = AllowEnum = {}));
var AvailabilityEnum;
(function (AvailabilityEnum) {
    AvailabilityEnum["public"] = "public";
    AvailabilityEnum["friend"] = "friend";
    AvailabilityEnum["onlyMe"] = "onlyMe";
})(AvailabilityEnum || (exports.AvailabilityEnum = AvailabilityEnum = {}));
