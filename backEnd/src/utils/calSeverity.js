import mongoose from "mongoose";
import { Issue } from "../models/issue.model.js";
import { Post } from "../models/post.model.js";
import { Reaction } from "../models/reaction.model.js";

const TYPE_WEIGHT = {
  PIPELINE_LEAK: 30,
  NO_WATER: 25,
  DRAINAGE_LEAK: 20,
  MUDDY_WATER: 15,
  GENERAL: 5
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
    type: issue.type
  });

  issue.severityScore = severityScore;
  await issue.save();
};

export {updateSeverity}