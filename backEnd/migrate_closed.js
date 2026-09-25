import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Issue } from './src/models/issue.model.js';
import { Post } from './src/models/post.model.js';
import { IssueLog } from './src/models/issueLog.model.js';
import { DB_NAME } from './src/constants.js';

dotenv.config();

const migrateDb = async () => {
    try {
        await mongoose.connect(`${process.env.MONGODB_URI}/${DB_NAME}`);
        console.log('DB connected');
        
        const issueResult = await Issue.updateMany({ status: 'CLOSED' }, { $set: { status: 'RESOLVED' } });
        console.log(`Updated ${issueResult.modifiedCount} issues from CLOSED to RESOLVED`);
        
        const postResult = await Post.updateMany({ status: 'CLOSED' }, { $set: { status: 'RESOLVED' } });
        console.log(`Updated ${postResult.modifiedCount} posts from CLOSED to RESOLVED`);
        
        const logResult = await IssueLog.updateMany({ status: 'CLOSED' }, { $set: { status: 'RESOLVED' } });
        console.log(`Updated ${logResult.modifiedCount} logs from CLOSED to RESOLVED`);
        
        const invalidIssues = await Issue.find({ status: { $nin: ["REPORTED", "ASSIGNED", "IN_PROGRESS", "RESOLVED"] } });
        console.log(`Found ${invalidIssues.length} issues with invalid status`);
        if (invalidIssues.length > 0) {
            invalidIssues.forEach(i => console.log(i._id, i.status));
        }

    } catch (err) {
        console.error('Error:', err);
    } finally {
        await mongoose.disconnect();
        console.log('DB disconnected');
    }
};

migrateDb();
