import { asyncHandler } from "../utils/asyncHandler.js"
import {ApiError} from "../utils/ApiError.js"
import { User} from "../models/user.model.js"
import { ApiResponse } from "../utils/apiResponse.js"
import { uploadOnCloudinary } from "../utils/cloudinary.js"
import { MunicipalCorporation } from "../models/mc.model.js"
import {Post} from "../models/post.model.js"
import { Issue } from "../models/issue.model.js"
import { Reaction } from "../models/reaction.model.js"
import { Comment } from "../models/comment.model.js"
import jwt from "jsonwebtoken"
import mongoose from "mongoose"
import bcrypt from "bcrypt"


  const createMunicipalCorporation = async (req, res) => {
  try {
    // 🔒 Allow only SUPER_ADMIN
    if (req.user.role !== "SUPER_ADMIN") {
      return res.status(403).json({ message: "Access denied" });
    }

    const { name, city } = req.body;

    if(!name || !city) {
        return res.status(401).json(new ApiError(401,"Name and city mandatory for registration"))
    }

    // 🔍 Check if already exists
    const existing = await MunicipalCorporation.findOne({city:city.toLowerCase()});
    if (existing) {
      return res.status(400).json({ message: "Municipal Corporation already exists" });
    }

    // ✅ Create MC
    const mc = await MunicipalCorporation.create({
      name,
      city
    });

    return res.status(201).json({
      message: "Municipal Corporation created successfully",
      data: mc
    });

  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
};


    const generateAccessAndRefereshTokens = async(userId) =>{
    try {
        const user = await User.findById(userId)
        const accessToken = await user.generateAccessToken()
        const refreshToken = await user.generateRefreshToken()

        user.refreshToken = refreshToken
        await user.save({ validateBeforeSave: false })
        return {accessToken, refreshToken}

    } catch (error) {
        console.error(error);
        throw new ApiError(500, "Something went wrong while generating referesh and access token")
    }
}


const registerUser = asyncHandler( async (req, res) => {
    // get user details from frontend
    // validation - not empty
    // check if user already exists: username, email
    // check for images, check for avatar
    // upload them to cloudinary, avatar
    // create user object - create entry in db
    // remove password and refresh token field from response
    // check for user creation
    // return res


    const {fullName, email, username, password, municipalCorporationId } = req.body
    //console.log("email: ", email);

    if (
        [fullName, email, username, password].some((field) => field?.trim() === "")
    ) {
        throw new ApiError(400, "All fields are required")
    }

    const existedUser = await User.findOne({
        $or: [{ username }, { email }]
    })

    if (existedUser) {
        throw new ApiError(409, "User with email or username already exists")
    }
    //console.log(req.files);

    const profileLocalPath = req.files?.profilePic?.[0]?.path;

    let profileUrl = "";

    // 👉 Upload only if file exists
    if (profileLocalPath) {
        const profile = await uploadOnCloudinary(profileLocalPath);

        if (!profile) {
            throw new ApiError(400, "Error uploading profile pic");
        }

        profileUrl = profile.url;
    }


    const user = await User.create({
        fullName,
        profilePic: profileUrl,
        email, 
        password,
        username: username.toLowerCase(),
        role: "CIVILIAN",
        municipalCorporationId
    })

    const createdUser = await User.findById(user._id).select(
        "-password -refreshToken"
    )

    if (!createdUser) {
        throw new ApiError(500, "Something went wrong while registering the user")
    }

    return res.status(201).json(
        new ApiResponse(200, createdUser, "User registered Successfully")
    )

} )

const loginUser = asyncHandler(async (req, res) =>{
    // req body -> data
    // username or email
    //find the user
    //password check
    //access and referesh token
    //send cookie

    const {email, username, password} = req.body
    console.log(email);

    if (!username && !email) {
        throw new ApiError(400, "username or email is required")
    }
    
    // Here is an alternative of above code based on logic discussed in video:
    // if (!(username || email)) {
    //     throw new ApiError(400, "username or email is required")
        
    // }

    const user = await User.findOne({
        $or: [{username}, {email}]
    })

    if (!user) {
        throw new ApiError(404, "User does not exist")
    }


   const isPasswordValid = await (password==user.password || user.isPasswordCorrect(password))

   if (!isPasswordValid) {
    throw new ApiError(401, "Invalid user credentials")
    }

   const {accessToken, refreshToken} = await generateAccessAndRefereshTokens(user._id)

    const loggedInUser = await User.findById(user._id)
        .select("-password -refreshToken")
        .populate("municipalCorporationId", "name city")

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .cookie("accessToken", accessToken, options)
    .cookie("refreshToken", refreshToken, options)
    .json(
        new ApiResponse(
            200, 
            {
                user: loggedInUser, accessToken, refreshToken
            },
            "User logged In Successfully"
        )
    )
})

const logoutUser = asyncHandler(async(req, res) => {
    await User.findByIdAndUpdate(
        req.user._id,
        {
            $unset: {
                refreshToken: 1 // this removes the field from document
            }
        },
        {
            new: true
        }
    )

    const options = {
        httpOnly: true,
        secure: true
    }

    return res
    .status(200)
    .clearCookie("accessToken", options)
    .clearCookie("refreshToken", options)
    .json(new ApiResponse(200, {}, "User logged Out"))
})


    const refreshAccessToken = asyncHandler(async (req, res) => {
    const incomingRefreshToken = req.cookies.refreshToken || req.body.refreshToken

    if (!incomingRefreshToken) {
        throw new ApiError(401, "unauthorized request")
    }

    try {
        const decodedToken = jwt.verify(
            incomingRefreshToken,
            process.env.REFRESH_TOKEN_SECRET
        )
    
        const user = await User.findById(decodedToken?._id)
    
        if (!user) {
            throw new ApiError(401, "Invalid refresh token")
        }
    
        if (incomingRefreshToken !== user?.refreshToken) {
            throw new ApiError(401, "Refresh token is expired or used")
            
        }
    
        const options = {
            httpOnly: true,
            secure: true
        }
    
        const {accessToken, newRefreshToken} = await generateAccessAndRefereshTokens(user._id)
    
        return res
        .status(200)
        .cookie("accessToken", accessToken, options)
        .cookie("refreshToken", newRefreshToken, options)
        .json(
            new ApiResponse(
                200, 
                {accessToken, refreshToken: newRefreshToken},
                "Access token refreshed"
            )
        )
    } catch (error) {
        throw new ApiError(401, error?.message || "Invalid refresh token")
    }

})


    const changeCurrentPassword = asyncHandler(async(req, res) => {
    const {oldPassword, newPassword} = req.body

    const user = await User.findById(req.user?._id)
    const isPasswordCorrect = await user.isPasswordCorrect(oldPassword)

    if (!isPasswordCorrect) {
        throw new ApiError(400, "Invalid old password")
    }

    user.password = newPassword
    await user.save({validateBeforeSave: false})

    return res
    .status(200)
    .json(new ApiResponse(200, {}, "Password changed successfully"))
})


const getCurrentUser = asyncHandler(async(req, res) => {
    const currentUser = await User.findById(req.user._id)
        .select("-password -refreshToken")
        .populate("municipalCorporationId", "name city");
    return res
    .status(200)
    .json(new ApiResponse(
        200,
        currentUser,
        "User fetched successfully"
    ))
})

// ===============================
// 🔹 5.FETCH MY POSTS
// ===============================

  const getMyPosts = asyncHandler(async (req, res) => {
  try {
    const posts = await Post.find({
      owner: req.user._id   // match logged-in user
    }).populate("owner", "username fullName").sort({ createdAt: -1 }).lean();

    const formattedPosts = await Promise.all(posts.map(async (post) => {
      const upvotes = await Reaction.countDocuments({ postId: post._id });
      const isUpvoted = await Reaction.exists({ postId: post._id, userId: req.user._id });
      const commentsCount = await Comment.countDocuments({ postId: post._id });
      return { ...post, upvotes, isUpvoted: !!isUpvoted, commentsCount };
    }));

    return res.status(200).json({
      message: "User posts fetched successfully",
      count: formattedPosts.length,
      posts: formattedPosts
    });

  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ===============================
// 🔹 5.FILTER BASED FETCHING
// ===============================

export const filterIssues = asyncHandler(async (req, res) => {

  const { category, status, severity } = req.query;

  const filter = {
    municipal_corporation_id: req.user.municipalCorporationId
  };

  // ✅ Category
  if (category) {
    filter.type = category;
  }

  // ✅ Status
  if (status) {
    filter.status = status;
  }

//   ✅ Severity
//   if (severity === "LOW") {
//     filter.severity_score = { $lte: 10 };
//   } 
//   else if (severity === "MEDIUM") {
//     filter.severity_score = { $gt: 10, $lte: 50 };
//   } 
//   else if (severity === "HIGH") {
//     filter.severity_score = { $gt: 50 };
//   }

  const issues = await Issue.find(filter).sort({ createdAt: -1 });

  res.status(200).json({
    count: issues.length,
    issues
  });

});



const getAllMunicipalCorporations = asyncHandler(async (req, res) => {
    const mcs = await MunicipalCorporation.find({}).select("name city");
    return res.status(200).json(new ApiResponse(200, mcs, "Municipal Corporations fetched successfully"));
});

export {
    registerUser,
    loginUser,
    logoutUser,
    refreshAccessToken,
    changeCurrentPassword,
    getCurrentUser,
    createMunicipalCorporation,
    getAllMunicipalCorporations,
    getMyPosts
}