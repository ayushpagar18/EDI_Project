import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Issue } from './src/models/issue.model.js';

dotenv.config();

const checkDb = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const validStatuses = ["REPORTED", "ASSIGNED", "IN_PROGRESS", "RESOLVED"];
        const invalidIssues = await Issue.find({ status: { $nin: validStatuses } });
        console.log(`Found ${invalidIssues.length} issues with invalid status:`);
        invalidIssues.forEach(i => console.log(i._id, i.status));
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await mongoose.disconnect();
    }
};

checkDb();
