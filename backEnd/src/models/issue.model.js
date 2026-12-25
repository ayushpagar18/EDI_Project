import mongoose,{Schema} from "mongoose"

const issueSchema=new mongoose.Schema({

  summary: String,

  type: {
    type: String,
    enum: [
      "CONTAMINATED_WATER",
      "PIPE_LEAKAGE",
      "WATERLOGGING"
    ]
  },

  location: {
    latitude: Number,
    longitude: Number
  },

  severityScore: {
    type: Number,
    default: 0
  },

  mediaUrl:String,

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

  createdBy: {
    type: Schema.Types.ObjectId,
    ref: "User"
  },

  linkedPosts:
    [{
      type: Schema.Types.ObjectId,
      ref: "Post"
    }]
  ,

  municipalCorporationId: {
    type: Schema.Types.ObjectId,
    ref: "MunicipalCorporation"
  }
},
    { timestamps: true }    
)

export const Issue=mongoose.model("Issue",issueSchema)