const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, "..", ".env") });

const { MongoClient } = require("mongodb");

const uri = process.env.MONGODB_URI;

if (typeof uri !== "string" || uri.trim() === "") {
    throw new Error(
        "MONGODB_URI is missing. Set it in your .env file (for example: MONGODB_URI=mongodb://127.0.0.1:27017)."
    );
}

const client = new MongoClient(uri);

let db;

async function connectDB() {
    await client.connect();
    db = client.db("foundit_db");
    console.log("MongoDB Connected Successfully!");
}

function getDB() {
    return db;
}

async function closeDB() {
    await client.close();
}

module.exports = { connectDB, getDB, closeDB };
