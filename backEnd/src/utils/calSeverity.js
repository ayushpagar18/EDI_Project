import mongoose from "mongoose";
import { Issue } from "../models/issue.model.js";
import { Post } from "../models/post.model.js";
import { Reaction } from "../models/reaction.model.js";

const TYPE_WEIGHT = {
  PIPE_LEAKAGE: 30,
  WATERLOGGING: 20,
  CONTAMINATED_WATER: 15
};

const calculateSeverity = ({ upvotes, postCount, issueType }) => {

  const typeWeight = TYPE_WEIGHT[issueType] || 5;

  const severityScore =
    (upvotes * 2) +
    (postCount * 5) +
    typeWeight;

  return Math.round(severityScore);
};



const updateSeverity = async (issueId) => {

  const issue = await Issue.findById(issueId);
  const postCount = await Post.countDocuments({ issueId });

  const upvotes = await Reaction.countDocuments({
    postId: { $in: await Post.find({ issueId }).distinct("_id") }
  });

  const severityScore = calculateSeverity({
    upvotes,
    postCount,
    issueType: issue.type
  });

  issue.severityScore = severityScore;
  await issue.save();
};

export {updateSeverity}