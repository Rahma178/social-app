import type { Request, Response, NextFunction } from "express";
import {  type ZodType } from "zod";
import { AppError } from "../utilitis/globalErrorHandling";
import { GraphQLError } from "graphql";

type ReqType = keyof Request;
type SchemaType = Partial<Record<ReqType, ZodType>>;

export const Validation = (schema: SchemaType) => {

    return async (req: Request, res: Response, next: NextFunction) => {

        const ResultError = [];
        for (const key of Object.keys(schema) as ReqType[]) {

            if (!schema[key]) continue;
            const result = schema[key].safeParse(req[key]);
            console.log(result);
            
            if (!result.success) {

                ResultError.push(result.error.message);
            }

        }

        if (ResultError.length > 0) {
            throw new AppError(JSON.parse(ResultError.join(", ")), 400);
        }

        next();
    }
}


export const validation_gql = async (schema: ZodType, args: any) => {
  const result = await schema.safeParseAsync(args);

  if (!result.success) {
    throw new GraphQLError("validation error", {
      extensions: {
        message: JSON.parse(result.error.message),
      },
    });
  }

  return true;
};