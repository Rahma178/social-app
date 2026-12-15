import { GraphQLEnumType, GraphQLInt, GraphQLObjectType, GraphQLString } from "graphql";

export const GenderEnum = new GraphQLEnumType({
    name: "GenderEnum",
    values: {
        male: { value: "male" },
        female: { value: "female" },
    },
});

export const UserType = new GraphQLObjectType({
    name: "getUser",
    fields: {
        id: { type: GraphQLInt },
        age: { type: GraphQLInt },
        name: { type: GraphQLString },
        gender: { type: GenderEnum },
    },
});