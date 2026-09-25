import mongoose,{Schema} from "mongoose";

const mcSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true
  },

  city: {
    type: String,
    required: true,
    lowercase:true,
    unique:true
  }

}, { timestamps: true });

export const MunicipalCorporation = mongoose.model(
  "MunicipalCorporation",
  mcSchema
);