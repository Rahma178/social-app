"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.schema_gql = void 0;
const graphql_1 = require("graphql");
const auth_fields_1 = __importDefault(require("../auth/graphql/auth.fields"));
exports.schema_gql = new graphql_1.GraphQLSchema({
    query: new graphql_1.GraphQLObjectType({
        name: "query",
        fields: {
            hello: {
                type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString),
                resolve: () => "hello",
            },
            ...auth_fields_1.default.query(),
        },
    }),
    mutation: new graphql_1.GraphQLObjectType({
        name: "mutation",
        fields: {
            ...auth_fields_1.default.mutation(),
        },
    }),
});
