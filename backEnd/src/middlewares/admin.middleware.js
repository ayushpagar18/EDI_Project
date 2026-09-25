import mongoose from "mongoose"
import { ApiError } from "../utils/ApiError.js";

// 🔒 Middleware to allow only MC_ADMIN
const verifyAdmin = (req, res, next) => {
  if (req.user.role !== "MC_ADMIN") {
    throw new ApiError(403,"Access denied")
  }
  next();
};

export {verifyAdmin}