import { Issue } from "../models/issue.model.js";
import mongoose from "mongoose"
import { ApiError } from "./ApiError.js";

// 🔹 Distance function
const getDistance = (lat1, lon1, lat2, lon2) => {
  const R = 6371e3;
  const toRad = (x) => (x * Math.PI) / 180;

  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) *
      Math.cos(toRad(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return R * c;
};

// 🔹 Main function (IMPORTANT)
const findMatchingIssue = async ({
  location,
  type,
  municipalCorporationId
}) => {
  const issues = await Issue.find({
    municipalCorporationId,
    type
  });

  console.log(location)

  for (let issue of issues) {

    console.log(issue.location.latitude);
    console.log(issue.location.longitude);

    const dist = getDistance(
      location.latitude,
      location.longitude,
      issue.location.latitude,
      issue.location.longitude
    );

    if (dist < 100) {
      return issue; // ✅ return immediately
    }
  }

  return null; // ❗ no match
};

export { getDistance, findMatchingIssue };