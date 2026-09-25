import express from "express";
import {
  getAllIssues,
  getIssueDetails,
  updateIssueStatus,
  getCompletedIssues,
  getSeverityScore,
  getAnalytics,
  getIssueTimeline,
  getTrendingIssues
} from "../controllers/issue.controller.js";

import { verifyJWT } from "../middlewares/auth.middleware.js";
import { verifyAdmin } from "../middlewares/admin.middleware.js";

const router = express.Router();

// ===============================
// 🔹 Routes (Admin Only)
// ===============================

// Get all issues
router.get(
  "/",
  verifyJWT,
  verifyAdmin,
  getAllIssues
);


router.get(
  "/completed",
  verifyJWT,
  verifyAdmin,
  getCompletedIssues
);

// Get analytics
router.get(
  "/analytics",
  verifyJWT,
  verifyAdmin,
  getAnalytics
);

// Get trending issues
router.get(
  "/trending",
  verifyJWT,
  getTrendingIssues
);

// Get issue details
router.get(
  "/:issueId",
  verifyJWT,
  getIssueDetails
);

// Get issue timeline
router.get(
  "/:issueId/timeline",
  verifyJWT,
  getIssueTimeline
);

// Update issue status
router.patch(
  "/:issueId/status",
  verifyJWT,
  verifyAdmin,
  updateIssueStatus
);

router.get(
    "/:issueId/severity",
    verifyJWT,
    getSeverityScore
)


export default router;