import mongoose from "mongoose";

/**
 * Connects to MongoDB Atlas using the MONGODB_URI environment variable.
 * Fails fast on missing URI so misconfigured deployments surface clearly in logs.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      "MONGODB_URI is not defined. Add it to server/.env or Render Environment Variables."
    );
  }

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`MongoDB Atlas connected: ${conn.connection.host}`);
  return conn;
}
