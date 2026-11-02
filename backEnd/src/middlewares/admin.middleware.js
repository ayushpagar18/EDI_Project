import mongoose from "mongoose"
import { ApiError } from "../utils/ApiError.js";

// 🔒 Middleware to allow only MC_ADMIN or SUPER_ADMIN
const verifyAdmin = (req, res, next) => {
  if (req.user.role !== "MC_ADMIN" && req.user.role !== "SUPER_ADMIN") {
    throw new ApiError(403,"Access denied")
  }
  next();
};

export {verifyAdmin}