import mongoose from "mongoose";

const connectDB = async (): Promise<void> => {
    try {
        const uri = process.env.MONGO_URI || "";
        if (!uri) {
            console.warn("WARNING: MONGO_URI is not defined in environment variables.");
        }
        await mongoose.connect(uri);
        console.log("MongoDB Connected ✅");
    } catch (err: any) {
        console.error("DB Error:", err.message);
        process.exit(1);
    }
};

export default connectDB;
