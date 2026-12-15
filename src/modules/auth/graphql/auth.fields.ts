import { GraphQLList } from "graphql";
import { UserType } from "./auth.type";
import authService from "../auth.service";
import { CreateUserArgs, GetUserArgs } from "./args";
import { validation_gql } from "../../../common/middleware/valodation";
import { authentication_gql } from "../../../common/middleware/authentication";
import { getUserSchema } from "../auth.validation";

class AuthFields {
    constructor() {}

    query = () => {
        return {
            getUser: {
                type: UserType,
                args: GetUserArgs,
                resolve: async(parent: any, args: any, context: any) => {
                    await validation_gql(getUserSchema, args);
                    const data = await authentication_gql(args.authorization);
                    // return authService.getUser(args);
                    return data?.user;
                },
            },
            getUsers: {
                type: new GraphQLList(UserType),
                resolve: () => {
                    return authService.getUsers();
                },
            },
        };
    };

    mutation = () => {
        return {
            createUser: {
                type: new GraphQLList(UserType), 
                args: CreateUserArgs,
                resolve: (parent: any, args: any, context: any) => {
                    return authService.createUser(args);
                },
            },
        };
    };
}

export default new AuthFields();