import { Post } from "../models/post.model.js";
import { Issue } from "../models/issue.model.js";
import { Reaction } from "../models/reaction.model.js";
import { Comment } from "../models/comment.model.js";
import { IssueLog } from "../models/issueLog.model.js";
import { uploadOnCloudinary } from "../utils/cloudinary.js";
import { ApiError } from "../utils/ApiError.js";
import { asyncHandler } from "../utils/asyncHandler.js";
import { updateSeverity } from "../utils/calSeverity.js";
import { classifyWithBERT } from "../utils/bertClassifier.js";
import {
  IMAGE_VERIFIABLE_CATEGORIES,
  verifyComplaintImage,
} from "../utils/imageClassifier.js";
import { findMatchingIssue } from "../utils/calDistance.js";
import { unlink } from "node:fs/promises";

const NO_EVIDENCE_MESSAGE = "No Evidence found in image";

const removeLocalMedia = async (mediaLocalPath) => {
  try {
    await unlink(mediaLocalPath);
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
};

// ===============================
// 🔹 1. CREATE POST + ISSUE
// ===============================
const createPost = asyncHandler(async (req, res) => {
  try {
    const { description } = req.body;

    const mediaFile = req.files?.media?.[0];
    if (mediaFile) {
      console.info("Express: Uploaded complaint image received", {
        filename: mediaFile.originalname,
        size: mediaFile.size,
      });
    } else {
      console.warn("Express: Complaint submission reached controller without an image");
    }

    const location = JSON.parse(req.body.location);
    const bertRes = await classifyWithBERT(description);
    const type = bertRes.category;
    const mediaLocalPath = mediaFile?.path;

    if (!mediaLocalPath) {
      throw new ApiError(400, "Media is required");
    }

    if (!type) {
      await removeLocalMedia(mediaLocalPath);
      return res.status(422).json({
        message: "The classified category has no configured image model",
      });
    }

    if (!IMAGE_VERIFIABLE_CATEGORIES.has(type)) {
      console.warn("Express: No image model is configured for the BERT category", {
        category: type,
      });
      await removeLocalMedia(mediaLocalPath);
      return res.status(422).json({ message: NO_EVIDENCE_MESSAGE });
    }

    let imageVerification;
    try {
      imageVerification = await verifyComplaintImage(mediaFile, type);
    } catch (error) {
      console.error("Express: Complaint rejected because image verification failed", {
        filename: mediaFile.originalname,
        category: type,
        error: error.message,
      });
      await removeLocalMedia(mediaLocalPath);

      if (error instanceof ApiError) {
        return res.status(error.statusCode).json({ message: error.message });
      }
      throw error;
    }

    if (!imageVerification.matched) {
      console.warn("Express: Complaint rejected because image did not match category", {
        filename: mediaFile.originalname,
        category: type,
        imageLabel: imageVerification.predicted_label,
      });
      await removeLocalMedia(mediaLocalPath);
      return res.status(422).json({ message: NO_EVIDENCE_MESSAGE });
    }

    console.info("Express: Complaint accepted after image verification", {
      filename: mediaFile.originalname,
      category: type,
      imageModel: imageVerification.model,
    });

    const uploaded = await uploadOnCloudinary(mediaLocalPath);
    if (!uploaded) {
      await removeLocalMedia(mediaLocalPath);
      return res.status(400).json({ message: "Media upload failed" });
    }

    const municipalCorporationId = req.user.municipalCorporationId;
    const matchingIssue = await findMatchingIssue({
      location,
      type,
      municipalCorporationId,
    });

    const post = await Post.create({
      description,
      municipalCorporationId,
      owner: req.user._id,
      type,
      mediaUrl: uploaded.url,
      location,
      issueId: matchingIssue?._id,
      status: matchingIssue?.status || "REPORTED",
    });

    let issue;
    let issueCreated = false;
    if (matchingIssue) {
      issue = await Issue.findByIdAndUpdate(
        matchingIssue._id,
        { $addToSet: { linkedPosts: post._id } },
        { new: true }
      );
    }

    if (!issue) {
      issue = await Issue.create({
        summary: description,
        type,
        mediaUrl: uploaded.url,
        location,
        status: "REPORTED",
        municipalCorporationId,
        linkedPosts: [post._id],
      });

      await IssueLog.create({
        issueId: issue._id,
        status: "REPORTED",
        changedBy: req.user._id,
        note: "Initial Complaint Filed",
      });
      issueCreated = true;
    }

    post.issueId = issue._id;
    post.status = issue.status;
    await post.save();

    await updateSeverity(issue._id);

    return res.status(201).json({
      message: "Complaint uploaded successfully",
      issueCreated,
      post,
      issue,
    });
  } catch (error) {
    const statusCode = error.statusCode || 500;
    return res.status(statusCode).json({ message: error.message });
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

// ===============================
// 🔹 5. BERT TEXT CLASSIFICATION
// ===============================
const classifyComplaintText = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) {
    throw new ApiError(400, "Text is required for classification");
  }

  const classification = await classifyWithBERT(text);
  return res.status(200).json({
    success: true,
    classification
  });
});

export {
  createPost,
  getPostsByMC,
  upvotePost,
  commentOnPost,
  getCommentsOfPost,
  classifyComplaintText
};