"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UserType = exports.GenderEnum = void 0;
const graphql_1 = require("graphql");
exports.GenderEnum = new graphql_1.GraphQLEnumType({
    name: "GenderEnum",
    values: {
        male: { value: "male" },
        female: { value: "female" },
    },
});
exports.UserType = new graphql_1.GraphQLObjectType({
    name: "getUser",
    fields: {
        id: { type: graphql_1.GraphQLInt },
        age: { type: graphql_1.GraphQLInt },
        name: { type: graphql_1.GraphQLString },
        gender: { type: exports.GenderEnum },
    },
});
