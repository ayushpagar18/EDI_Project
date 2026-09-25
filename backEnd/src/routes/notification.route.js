
import express from "express";
import { verifyJWT } from "../middlewares/auth.middleware.js";
import { getMyNotifications, markAsRead, getUnreadCount } from "../controllers/notification.controller.js";

const router = express.Router();

router.use(verifyJWT);

router.route("/").get(getMyNotifications);
router.route("/unread-count").get(getUnreadCount);
router.route("/:notificationId/read").patch(markAsRead);

export default router;
