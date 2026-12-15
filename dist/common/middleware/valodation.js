"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validation_gql = exports.Validation = void 0;
const globalErrorHandling_1 = require("../utilitis/globalErrorHandling");
const graphql_1 = require("graphql");
const Validation = (schema) => {
    return async (req, res, next) => {
        const ResultError = [];
        for (const key of Object.keys(schema)) {
            if (!schema[key])
                continue;
            const result = schema[key].safeParse(req[key]);
            console.log(result);
            if (!result.success) {
                ResultError.push(result.error.message);
            }
        }
        if (ResultError.length > 0) {
            throw new globalErrorHandling_1.AppError(JSON.parse(ResultError.join(", ")), 400);
        }
        next();
    };
};
exports.Validation = Validation;
const validation_gql = async (schema, args) => {
    const result = await schema.safeParseAsync(args);
    if (!result.success) {
        throw new graphql_1.GraphQLError("validation error", {
            extensions: {
                message: JSON.parse(result.error.message),
            },
        });
    }
    return true;
};
exports.validation_gql = validation_gql;
