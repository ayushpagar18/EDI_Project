import { asyncHandler } from "../utils/asyncHandler.js";
import { Issue } from "../models/issue.model.js";
import { Comment } from "../models/comment.model.js";
import { AdminProfile } from "../models/adminProfile.model.js";
import { Post } from "../models/post.model.js";
import mongoose from "mongoose"
import { ApiError } from "../utils/ApiError.js";


const completeAdminProfile = asyncHandler(async (req, res) => {

  const { department, designation, employeeCode } = req.body;

  // check if already exists
  const existing = await AdminProfile.findOne({ userId: req.user._id });

  if (existing) {
    throw new ApiError(400, "Profile already completed");
  }

  const profile = await AdminProfile.create({
    userId: req.user._id,
    municipalCorporationId: req.user.municipalCorporationId,
    department,
    designation,
    employeeCode
  });

  return res.status(201).json({
    message: "Admin profile completed",
    profile
  });

});


export {
completeAdminProfile
}
