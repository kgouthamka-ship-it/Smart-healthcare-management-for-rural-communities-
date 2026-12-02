import mongoose from 'mongoose';
import { config } from './index';

export const connectDB = async (): Promise<void> => {
  try {
    if (!config.mongodbUri) {
      console.error('❌ MONGODB_URI is not defined in environment variables');
      process.exit(1);
    }
    const conn = await mongoose.connect(config.mongodbUri);
    console.log(`✅ MongoDB Atlas connected successfully: ${conn.connection.host}`);
  } catch (error: any) {
    console.error(`❌ MongoDB Atlas connection failed: ${error.message}`);
    process.exit(1);
  }
};
