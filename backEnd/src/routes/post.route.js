import express from "express";
import {
  createPost,
  getPostsByMC,
  upvotePost,
  commentOnPost,
  getCommentsOfPost,
  classifyComplaintText
} from "../controllers/post.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";
import { upload } from "../middlewares/multer.middleware.js";

const router = express.Router();

// 🔹 BERT Text Classification Route
router.post(
  "/classify-text",
  verifyJWT,
  classifyComplaintText
);



// 🔹 1. Create Post (with media upload)
router.post(
  "/upload-post",
  verifyJWT,
  upload.fields([{name: "media",maxCount:1}]),
  createPost
);


// 🔹 2. Get Feed (MC-wise posts)
router.get(
  "/feed",
  verifyJWT,
  getPostsByMC
);


// 🔹 3. Upvote Post
router.post(
  "/:postId/upvote",
  verifyJWT,
  upvotePost
);


// 🔹 4. Comment on Post
router.post(
  "/:postId/comment",
  verifyJWT,
  commentOnPost
);

router.get("/:postId/comments",
       verifyJWT, 
       getCommentsOfPost
);




export default router;