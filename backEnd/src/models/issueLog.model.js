import mongoose,{Schema} from "mongoose";

const issueLogSchema = new mongoose.Schema({
  issueId: {
    type: Schema.Types.ObjectId,
    ref: "Issue",
    required: true
  },

  status: {
    type: String,
    enum: [
      "REPORTED",
      "ASSIGNED",
      "IN_PROGRESS",
      "RESOLVED"
    ],
    required: true
  },

  changedBy: {
    type: Schema.Types.ObjectId,
    ref: "User",   // MC_ADMIN
    required: true
  },

  note: {
    type: String,
    default: ""
  }

}, { timestamps: true });

export const IssueLog = mongoose.model("IssueLog", issueLogSchema);