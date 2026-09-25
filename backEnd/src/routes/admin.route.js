import express from "express";

import {
  completeAdminProfile
} from "../controllers/admin.controller.js";

import { verifyAdmin } from "../middlewares/admin.middleware.js";
import { verifyJWT } from "../middlewares/auth.middleware.js";

const router = express.Router();


router.post(
  "/profile/complete",
  verifyJWT,
  verifyAdmin,
  completeAdminProfile
);

export default router;