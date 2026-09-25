import mongoose from 'mongoose';
import dotenv from 'dotenv';
import { Issue } from './src/models/issue.model.js';

dotenv.config();

const checkDb = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        const issues = await Issue.find();
        console.log(`Total Issues: ${issues.length}`);
        issues.forEach(i => console.log(`Issue ID: ${i._id}, Status: "${i.status}"`));
    } catch (err) {
        console.error('Error:', err);
    } finally {
        await mongoose.disconnect();
    }
};

checkDb();
