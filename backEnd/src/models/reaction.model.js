import mongoose,{Schema} from "mongoose"

const reactionSchema=new mongoose.Schema({

   userId: {
    type: Schema.Types.ObjectId,
    ref: "User"
  },

  postId: {
    type: Schema.Types.ObjectId,
    ref: "Post"
  }

},
    { timestamps: true }    
)

export const Reaction=mongoose.model("Reaction",reactionSchema)