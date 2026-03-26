import dotenv from "dotenv";
dotenv.config();

import express, { Application } from "express";
import cors from "cors";
import connectDB from "./config/db";
import authRoutes from "./routes/auth";
import userRoutes from "./routes/user";
import assetRoutes from "./routes/asset";
import locationRoutes from "./routes/location";

const app: Application = express();

// Connect Database
connectDB();

app.use(cors());
app.use(express.json());

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/assets", assetRoutes);
app.use("/api/locations", locationRoutes);

app.listen(5000, () => {
    console.log("Server running on http://localhost:5000");
});
