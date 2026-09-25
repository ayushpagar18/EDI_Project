import { Router } from "express";
import { 
    loginUser, 
    logoutUser, 
    registerUser, 
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    createMunicipalCorporation,
    getAllMunicipalCorporations,
    getMyPosts

} from "../controllers/user.controller.js";
import {upload} from "../middlewares/multer.middleware.js"
import { verifyJWT } from "../middlewares/auth.middleware.js";


const router = Router()

router.route("/register").post(
    upload.fields([
        {
            name:"profilePic",
            maxCount: 1
        }, 
    ]),
    registerUser
    )

router.route("/login").post(loginUser)
router.route("/mcs").get(getAllMunicipalCorporations)

//secured routes
router.route("/logout").post(verifyJWT,  logoutUser)
router.route("/refresh-token").post(refreshAccessToken)
router.route("/change-password").post(verifyJWT, changeCurrentPassword)
router.route("/current-user").get(verifyJWT, getCurrentUser)
router.route("/create-mc").post(verifyJWT,createMunicipalCorporation)
router.get("/my-posts", verifyJWT, getMyPosts);

export default router