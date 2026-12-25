import { asyncHandler } from "../utils/asyncHandler.js";
import { Issue } from "../models/issue.model.js";
import { Post } from "../models/post.model.js";
import { Reaction } from "../models/reaction.model.js";
import { Comment } from "../models/comment.model.js";
import { IssueLog } from "../models/issueLog.model.js";
import { ApiError } from "../utils/ApiError.js";
import mongoose from "mongoose";

// ===============================
// 🔹 1. GET ALL ISSUES (Admin)
// ===============================
const getAllIssues = asyncHandler(async (req, res) => {

  const issues = await Issue.find({
    municipalCorporationId: req.user.municipalCorporationId
  })
  .sort({ createdAt: -1 })
  .populate({
    path: "linkedPosts",
    populate: { path: "owner", select: "fullName username" }
  })
  .lean();

  const formattedIssues = await Promise.all(issues.map(async (issue) => {
    let totalUpvotes = 0;
    let totalComments = 0;
    let issueOwner = null;
    const complaintCount = issue.linkedPosts?.length || 0;
    
    if (issue.linkedPosts && issue.linkedPosts.length > 0) {
      // Use the author from the first linked post as the original reporter
      issueOwner = issue.linkedPosts[0].owner;
      for (const post of issue.linkedPosts) {
        totalUpvotes += await Reaction.countDocuments({ postId: post._id });
        totalComments += await Comment.countDocuments({ postId: post._id });
      }
    }
    return { ...issue, upvotes: totalUpvotes, commentsCount: totalComments, complaintCount, createdBy: issueOwner };
  }));

  return res.status(200).json({
    count: formattedIssues.length,
    issues: formattedIssues
  });
});

// ===============================
// 🔹 2. GET ISSUE DETAILS
// ===============================
const getIssueDetails = asyncHandler(async (req, res) => {

  const { issueId } = req.params;

  const issue = await Issue.findById(issueId)
    .populate("linkedPosts");

  if (!issue) {
    throw new ApiError(404, "Issue not found");
  }

  return res.status(200).json(issue);
});

const getCompletedIssues = asyncHandler(async (req, res) => {

  const issues = await Issue.find({
    municipalCorporationId: req.user.municipalCorporationId,
    status: "RESOLVED" // 🔥 filter
  })

  return res.status(200).json({
    count: issues.length,
    issues
  });

});


import { Notification } from "../models/notification.model.js";

// ===============================
// 🔹 3. UPDATE ISSUE STATUS
// ===============================
const updateIssueStatus = asyncHandler(async (req, res) => {

  const { issueId } = req.params;
  const { status } = req.body;

  const issue = await Issue.findById(issueId);

  if (!issue) {
    throw new ApiError(404, "Issue not found");
  }

  // 🔹 Update issue status
  issue.status = status;
  await issue.save();

  // 🔹 Update all related posts
  await Post.updateMany(
    { issueId: issue._id },
    { $set: { status } }
  );

  // 🔹 Log Issue History
  await IssueLog.create({
    issueId: issue._id,
    status: status,
    changedBy: req.user._id
  });

  // 🔹 Send Notifications to Post Owners
  const relatedPosts = await Post.find({ issueId: issue._id }).select("owner");
  const uniqueOwners = [...new Set(relatedPosts.map(p => p.owner.toString()))];
  
  for (const ownerId of uniqueOwners) {
    await Notification.create({
      userId: ownerId,
      title: "Complaint Status Updated",
      message: `Your complaint status has been updated to ${status}.`,
      type: "STATUS_UPDATE",
      relatedId: issue._id
    });
  }

  return res.status(200).json({
    message: "Issue and related posts updated",
    issue
  });
});

const getSeverityScore = asyncHandler(async (req, res) => {
  const { issueId } = req.params;
  if (!issueId) throw new ApiError(400, "Issue ID is required");
  const issue = await Issue.findById(issueId).select("severityScore");
  if (!issue) throw new ApiError(404, "Issue not found");
  return res.status(200).json({ issueId, severityScore: issue.severityScore });
});

// ===============================
// 🔹 ANALYTICS DASHBOARD
// ===============================
const getAnalytics = asyncHandler(async (req, res) => {
  const mcId = new mongoose.Types.ObjectId(req.user.municipalCorporationId);

  // 1. Issues per Category
  const issuesByCategory = await Issue.aggregate([
    { $match: { municipalCorporationId: mcId } },
    { $group: { _id: "$type", count: { $sum: 1 } } },
    { $project: { type: "$_id", count: 1, _id: 0 } }
  ]);

  // 2. Average Resolution Time
  const resolvedIssues = await Issue.find({ municipalCorporationId: mcId, status: "RESOLVED" }).select("createdAt updatedAt");
  let avgResolutionHours = 0;
  if (resolvedIssues.length > 0) {
    const totalTimeMs = resolvedIssues.reduce((acc, issue) => acc + (new Date(issue.updatedAt) - new Date(issue.createdAt)), 0);
    avgResolutionHours = (totalTimeMs / resolvedIssues.length) / (1000 * 60 * 60);
  }

  // 3. Monthly Trends with Status Breakdown
  const monthlyTrends = await Issue.aggregate([
    { $match: { municipalCorporationId: mcId } },
    {
      $group: {
        _id: { month: { $month: "$createdAt" }, year: { $year: "$createdAt" }, status: "$status" },
        count: { $sum: 1 }
      }
    },
    { $sort: { "_id.year": 1, "_id.month": 1 } }
  ]);

  const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  
  // Transform to { month: "Jan", year: 2026, REPORTED: 2, RESOLVED: 3, ... }
  const formattedMonthlyMap = {};
  monthlyTrends.forEach(t => {
    const key = `${t._id.year}-${t._id.month}`;
    if (!formattedMonthlyMap[key]) {
      formattedMonthlyMap[key] = {
        month: monthNames[t._id.month - 1],
        monthNum: t._id.month,
        year: t._id.year
      };
    }
    formattedMonthlyMap[key][t._id.status] = t.count;
  });

  const formattedMonthly = Object.values(formattedMonthlyMap).sort((a, b) => {
    if (a.year === b.year) return a.monthNum - b.monthNum;
    return a.year - b.year;
  });

  return res.status(200).json({
    issuesByCategory,
    averageResolutionTime: `${avgResolutionHours.toFixed(1)} hours`,
    monthlyTrends: formattedMonthly
  });
});

// ===============================
// 🔹 ISSUE HISTORY TIMELINE
// ===============================
const getIssueTimeline = asyncHandler(async (req, res) => {
  const { issueId } = req.params;
  const history = await IssueLog.find({ issueId })
    .populate("changedBy", "fullName username")
    .sort({ createdAt: 1 });

  return res.status(200).json(history);
});

// ===============================
// 🔹 TRENDING ISSUES
// ===============================
const getTrendingIssues = asyncHandler(async (req, res) => {
  const mcId = req.user.municipalCorporationId;
  const trending = await Issue.find({ municipalCorporationId: mcId })
    .sort({ severityScore: -1, createdAt: -1 })
    .limit(10)
    .populate({
      path: "linkedPosts",
      populate: { path: "owner", select: "fullName username" }
    })
    .lean();

  return res.status(200).json(trending);
});

export {
  getAllIssues,
  getIssueDetails,
  updateIssueStatus,
  getCompletedIssues,
  getSeverityScore,
  getAnalytics,
  getIssueTimeline,
  getTrendingIssues
};