import mongoose,{Schema} from "mongoose"

const commentSchema=new mongoose.Schema({

  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post"
  },

  userId: {
    type: Schema.Types.ObjectId,
    ref: "User"
  },

  content: String
},
    { timestamps: true }    
)

export const Comment=mongoose.model("Comment",commentSchema)