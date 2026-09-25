import express, { json } from "express"
import { ApiResponse } from "./utils/apiResponse.js";
import cookieParser from "cookie-parser"
import cors from "cors"
const app = express();

app.use(cors({
    origin: ["http://localhost:5173", "http://localhost:5174"], // frontend URL
    credentials: true
}));

app.use(express.json({ limit: "16kb" }))
app.use(express.urlencoded({ extended: true, limit: "16kb" }))
app.use(express.static("public"))
app.use(cookieParser())


app.use("/api/v1/hello", (req, res) => {
    return res.status(201).json(
        new ApiResponse(200, null, "Hello")
    )
}
)

import userRouter from "./routes/user.route.js"
import postRouter from "./routes/post.route.js"
import adminRouter from "./routes/admin.route.js"
import issueRouter from "./routes/issue.route.js"
import notificationRouter from "./routes/notification.route.js"

app.use("/api/v1/users", userRouter)
app.use("/api/v1/posts", postRouter)
app.use("/api/v1/admins", adminRouter)
app.use("/api/v1/issues", issueRouter)
app.use("/api/v1/notifications", notificationRouter)

export default app;