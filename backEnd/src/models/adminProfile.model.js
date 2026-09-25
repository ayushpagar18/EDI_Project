import mongoose,{Schema} from "mongoose";

const adminProfileSchema = new mongoose.Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    unique: true   // one profile per admin
  },

  municipalCorporationId: {
    type: Schema.Types.ObjectId,
    ref: "MunicipalCorporation",
    required: true
  },

  department: {
    type: String,
    required: true
  },

  designation: {
    type: String,
    required: true
  },

  employeeCode: {
    type: String,
    required: true,
    unique: true
  }

}, { timestamps: true });

export const AdminProfile = mongoose.model(
  "AdminProfile",
  adminProfileSchema
);