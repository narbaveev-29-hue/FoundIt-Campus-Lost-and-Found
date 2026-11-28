const { MongoClient } = require("mongodb");

const client = new MongoClient("mongodb://127.0.0.1:27017");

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
