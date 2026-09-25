import { Post } from "../models/post.model.js";
import { Issue } from "../models/issue.model.js";
import { Reaction } from "../models/reaction.model.js";
import { Comment } from "../models/comment.model.js";
import { IssueLog } from "../models/issueLog.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";

import { updateSeverity } from "../utils/calSeverity.js";

// ===============================
// 🔹 1. CREATE POST + ISSUE
// ===============================
  const createPost = asyncHandler (async(req, res) => {
  try {
    const { description,type} = req.body;
    let location = JSON.parse(req.body.location);

   const mediaLocalPath = req.files?.media?.[0]?.path;

   let mediaUrl="";
   if(!mediaLocalPath) {
        throw new ApiError(400,"Media is required")
   }

   if (mediaLocalPath) {
      const uploaded = await uploadOnCloudinary(mediaLocalPath);
      if (!uploaded) {
        return res.status(400).json({ message: "Media upload failed" });
      }
      mediaUrl = uploaded.url;
    }

    // ✅ Create Post
    const post = await Post.create({
      description,
      municipalCorporationId:req.user.municipalCorporationId,
      owner:req.user._id,
      type,
      mediaUrl: mediaUrl,
      location,
    });

    // ✅ Create Issue (1 post = 1 issue initially)
    // const issue = await Issue.create({
    //   summary: description, // later replace with AI
    //   issue_type: "GENERAL", // later AI detect
    //   latitude,
    //   longitude,
    //   media_url:mediaUrl,
    //   severity_score: 0,
    //   status: "REPORTED",
    //   linkedPosts:post._id,
    //   municipalCorporationId: req.user.municipalCorporationId
    // });

    // 🔗 Link Post → Issue
    const issue = await Issue.create({
      summary: description,
      type,
      mediaUrl: mediaUrl,
      location,
      status: "REPORTED",
      municipalCorporationId:req.user.municipalCorporationId,
      linkedPosts: [post._id]
    });

    await IssueLog.create({
      issueId: issue._id,
      status: "REPORTED",
      changedBy: req.user._id,
      note: "Initial Complaint Filed"
    });

    post.issueId = issue._id;
    await post.save();

    updateSeverity(issue._id);
    

    return res.status(201).json({
      message: "Post and Issue created",
      post,
      issue
    });

  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});


// ===============================
// 🔹 2. GET POSTS (MC FEED)
// ===============================
  const getPostsByMC = asyncHandler(async (req, res) => {

  const posts = await Post.find({
    municipalCorporationId: req.user.municipalCorporationId
  }).populate("owner", "username fullName").sort({ createdAt: -1 }).lean();

  const formattedPosts = await Promise.all(posts.map(async (post) => {
    const upvotes = await Reaction.countDocuments({ postId: post._id });
    const isUpvoted = await Reaction.exists({ postId: post._id, userId: req.user._id });
    const commentsCount = await Comment.countDocuments({ postId: post._id });
    return { ...post, upvotes, isUpvoted: !!isUpvoted, commentsCount };
  }));

  return res.status(200).json(formattedPosts);

});

// ===============================
// 🔹 3. UPVOTE POST 
// ===============================

  const upvotePost = asyncHandler(async (req, res) => {

  const { postId } = req.params;

  const existing = await Reaction.findOne({
    userId: req.user._id,
    postId
  });

  if (existing) {
    throw new ApiError(400, "Already upvoted");
  }

  await Reaction.create({
    userId: req.user._id,
    postId
  });

  const post = await Post.findById(postId);
  if (post && post.issueId) {
    await updateSeverity(post.issueId);
  }

  return res.status(200).json({
    message: "Upvoted successfully"
  });

});


import { Notification } from "../models/notification.model.js";

// ===============================
// 🔹 4.COMMENT ON POST
// ===============================
  const commentOnPost = asyncHandler(async (req, res) => {

  const { postId } = req.params;
  const { content } = req.body;

  if (!content) {
    throw new ApiError(400, "Comment cannot be empty");
  }

  const comment = await Comment.create({
    postId,
    userId: req.user._id,
    content
  });

  const post = await Post.findById(postId);
  if (post && post.owner.toString() !== req.user._id.toString()) {
    await Notification.create({
      userId: post.owner,
      title: "New Comment on your Complaint",
      message: `${req.user.username || "Someone"} commented on your complaint.`,
      type: "NEW_COMMENT",
      relatedId: postId
    });
  }

  return res.status(201).json({
    message: "Comment added",
    comment
  });

});

const getCommentsOfPost = asyncHandler(async (req, res) => {

  const { postId } = req.params;

  if (!postId) {
    throw new ApiError(400, "Post ID is required");
  }

  const comments = await Comment.find({ postId })
    .populate("userId", "fullName email")
    .sort({ createdAt: -1 });

  return res.status(200).json({
    count: comments.length,
    comments
  });

});



export {createPost,
        getPostsByMC,
        upvotePost,
        commentOnPost,
        getCommentsOfPost
}