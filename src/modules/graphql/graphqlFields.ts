import { GraphQLNonNull, GraphQLObjectType, GraphQLSchema, GraphQLString } from "graphql";
import authFields from "../auth/graphql/auth.fields";

export const schema_gql = new GraphQLSchema({
    query: new GraphQLObjectType({
        name: "query",
        fields: {
            hello: {
                type: new GraphQLNonNull(GraphQLString),
                resolve: () => "hello",
            },
            ...authFields.query(),
        },
    }),

    mutation: new GraphQLObjectType({
        name: "mutation",
        fields: {
            ...authFields.mutation(),
        },
    }),
});