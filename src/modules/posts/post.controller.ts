import { Router } from "express";
import PS from './post.service';
import * as PV from './post.validation';
import multerCloud from "../../common/middleware/multer.cloud.js";
import { StoreEnum } from "../../common/enum/multer.enum.js";
import { authentication } from '../../common/middleware/authentication';
import { Validation } from "../../common/middleware/valodation";
const postRouter = Router()


postRouter.post("/",
    authentication,
    multerCloud({}).array("attachments", 5),
    Validation(PV.createPostSchema),
    PS.createPost)


postRouter.patch("/:postId",
    authentication,
    multerCloud({}).array("attachments", 5),
    Validation(PV.updatePostSchema),
    PS.updatePost)
   
    
postRouter.delete("/:postId",
    authentication,
    PS.deletePost
);


postRouter.get("/", authentication, PS.getPosts);

postRouter.get("/:postId", authentication, PS.getSinglePost);

    
export default postRouter