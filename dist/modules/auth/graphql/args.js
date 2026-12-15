"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.CreateUserArgs = exports.GetUserArgs = void 0;
const graphql_1 = require("graphql");
const auth_type_1 = require("./auth.type");
exports.GetUserArgs = {
    id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
};
exports.CreateUserArgs = {
    id: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
    age: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLInt) },
    name: { type: new graphql_1.GraphQLNonNull(graphql_1.GraphQLString) },
    gender: { type: new graphql_1.GraphQLNonNull(auth_type_1.GenderEnum) },
};
