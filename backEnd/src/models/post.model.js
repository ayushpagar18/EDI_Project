import mongoose,{Schema} from "mongoose"

const postSchema=new mongoose.Schema({

  mediaUrl: String,
  description: String,

  location: {
    latitude: Number,
    longitude: Number
  },

  owner: {
    type: Schema.Types.ObjectId,
    ref: "User"
  },

  municipalCorporationId: {
    type: Schema.Types.ObjectId,
    ref: "MunicipalCorporation"
  },

  issueId: {
    type: Schema.Types.ObjectId,
    ref: "Issue",
  },

  type: {
    type: String,
    enum: [
      "PIPELINE_LEAK",
      "NO_WATER",
      "MUDDY_WATER",
      "DRAINAGE_LEAK",
      "WATERLOGGING",
      "SPILLED_WATER"
    ]
  },

  status: {
    type: String,
    enum: [
      "REPORTED",
      "ASSIGNED",
      "IN_PROGRESS",
      "RESOLVED"
    ],
    default: "REPORTED"
  },

  isResolvedConfirmed: {
    type: Boolean,
    default: false
  }
},
    { timestamps: true }    
)

export const Post=mongoose.model("Post",postSchema)