"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const graphql_1 = require("graphql");
const auth_type_1 = require("./auth.type");
const auth_service_1 = __importDefault(require("../auth.service"));
const args_1 = require("./args");
const valodation_1 = require("../../../common/middleware/valodation");
const authentication_1 = require("../../../common/middleware/authentication");
const auth_validation_1 = require("../auth.validation");
class AuthFields {
    constructor() { }
    query = () => {
        return {
            getUser: {
                type: auth_type_1.UserType,
                args: args_1.GetUserArgs,
                resolve: async (parent, args, context) => {
                    await (0, valodation_1.validation_gql)(auth_validation_1.getUserSchema, args);
                    const data = await (0, authentication_1.authentication_gql)(args.authorization);
                    // return authService.getUser(args);
                    return data?.user;
                },
            },
            getUsers: {
                type: new graphql_1.GraphQLList(auth_type_1.UserType),
                resolve: () => {
                    return auth_service_1.default.getUsers();
                },
            },
        };
    };
    mutation = () => {
        return {
            createUser: {
                type: new graphql_1.GraphQLList(auth_type_1.UserType),
                args: args_1.CreateUserArgs,
                resolve: (parent, args, context) => {
                    return auth_service_1.default.createUser(args);
                },
            },
        };
    };
}
exports.default = new AuthFields();
