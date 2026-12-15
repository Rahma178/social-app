import { PORT } from "./config/config.service";
import express from "express";
import type { Request, Response, NextFunction } from "express";
import cors from "cors";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { AppError, GlobalErrorHandling } from "./common/utilitis/globalErrorHandling";
import authRouter from "./modules/auth/auth.controller";
import ConnectionDB from "./DB/connectionDB";
import RedisService from "./DB/redis.connection";
import userRouter from "./modules/users/user.controller";
// import { success_response } from "./common/utilitis/success.responce";
import { default_success } from "./common/middleware/success.res.middleware";
import { S3Service } from "./common/service/s3.service";
import { pipeline } from "stream/promises";
import notificationService from "./common/service/notification.service";
import postRouter from "./modules/posts/post.controller";
import commentRouter from "./modules/comments/comment.controller";
import {
  GraphQLEnumType,
  GraphQLInt,
  GraphQLList,
  GraphQLNonNull,
  GraphQLObjectType,
  GraphQLSchema,
  GraphQLString,
} from "graphql";

import { createHandler } from "graphql-http/lib/use/express";
import { schema_gql } from "./modules/graphql/graphqlFields";
import notificationRouter from "./modules/notifications/notification.controller";

const app = express();
const port = PORT;

const limiter = rateLimit({
  windowMs: 60 * 5 * 1000,
  limit: 20,
  message: {
    success: false,
    message: "Too Many Request...",
  },
});

export const bootstrap = async () => {
  app.use(express.json(), cors(), helmet(), limiter);

  await ConnectionDB();
  await RedisService.connect();

  app.get("/", (req: Request, res: Response, next: NextFunction) => {
    res.status(200).json({ message: "hello on my app" });
  });

  app.post("/send-notification", async (req: Request, res: Response, next: NextFunction) => {
    console.log(req.body);
    await notificationService.sendNotification({
      token: req.body.token,
      data: {
        title: "hi hi hi ",
        body: "hi tany ya negm",
      },
    });
  });

  // app.use(success_response);

  app.use("/auth", authRouter);
  app.use("/user", userRouter);
  app.use("/posts", postRouter);
  app.use("/comments", commentRouter);
  app.use("/notifications", notificationRouter);

  app.get("/upload", async (req: Request, res: Response, next: NextFunction) => {
    const { folderName } = req.query as { folderName: string };
    const { Contents } = await new S3Service().getFiles(folderName);
    const data = Contents?.map((file) => {
      return { key: file.Key };
    });
    res.status(200).json({ data });
  });

  app.get("/upload/pre-signed/*path", async (req: Request, res: Response, next: NextFunction) => {
    const { path } = req.params as { path: string[] };
    const Key = path.join("/");
    const download = typeof req.query.download === "string" ? req.query.download : undefined;
    const url = await new S3Service().getPreSignedUrl({ Key, download });

    res.status(200).json({ url });
  });

  app.get("/upload/*path", async (req: Request, res: Response, next: NextFunction) => {
    const { path } = req.params as { path: string[] };
    const Key = path.join("/");
    const { download } = req.query;

    const result = await new S3Service().getFile(Key);
    const stream = result.Body as NodeJS.ReadableStream;

    res.setHeader("Content-type", result.ContentType!);
    res.setHeader("cross-origin-resource-policy", "cross-origin");

    if (download && download == "true") {
      res.setHeader("Content-Disposition", `attachment; filename="${path.pop()}"`);
    }

    pipeline(stream, res);
  });

  // // ================= GraphQL =================

  app.use("/graphql", createHandler({ schema: schema_gql }));

  // const GenderEnum = new GraphQLEnumType({
  //   name: "GenderEnum",
  //   values: {
  //     male: { value: "male" },
  //     female: { value: "female" },
  //   },
  // });

  // const userType = new GraphQLObjectType({
  //   name: "getUser",
  //   fields: {
  //     id: { type: GraphQLInt },
  //     name: { type: GraphQLString },
  //     age: { type: GraphQLInt },
  //     gender: { type: GenderEnum },
  //   },
  // });

  // const schema = new GraphQLSchema({
  //   query: new GraphQLObjectType({
  //     name: "query",
  //     fields: {
  //       hello: {
  //         type: new GraphQLNonNull(GraphQLString),
  //         resolve: () => {
  //           return "hello";
  //         },
  //       },
  //       getUser: {
  //         type: userType,
  //         args: {
  //           id: { type: new GraphQLNonNull(GraphQLInt) },
  //         },
  //         resolve: (parent, args) => {
  //           const { id } = args;
  //           return users.find((user) => user.id === id);
  //         },
  //       },
  //       getUsers: {
  //         type: new GraphQLList(userType),
  //         resolve: () => {
  //           return users;
  //         },
  //       },
  //     },
  //   }),

  //   mutation: new GraphQLObjectType({
  //     name: "mutation",
  //     fields: {
  //       createUser: {
  //         type: new GraphQLList(userType),
  //         args: {
  //           id: { type: new GraphQLNonNull(GraphQLInt) },
  //           age: { type: new GraphQLNonNull(GraphQLInt) },
  //           name: { type: new GraphQLNonNull(GraphQLString) },
  //           gender: { type: new GraphQLNonNull(GenderEnum) },
  //         },
  //         resolve: (parent, args) => {
  //           const userExists = users.some((user) => user.id === args.id);

  //           if (userExists) {
  //             throw new AppError("User already exists");
  //           }

  //           users.push(args);
  //           return users;
  //         },
  //       },
  //     },
  //   }),
  // });

  // app.use("/graphql", createHandler({ schema }));

  // // ===========================================

  app.use("/*demo", (req: Request, res: Response, next: NextFunction) => {
    throw new AppError(`Url:${req.originalUrl} with method:${req.method} not found`, 404);
  });

  app.use(default_success);

  app.use(GlobalErrorHandling);

  app.listen(port, () => console.log(`Example app listening on port ${port}!`));
};

export default bootstrap;