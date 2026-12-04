const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const { connectDB } = require("./config/database");

const itemRoutes = require("./routes/items");
const authRoutes = require("./routes/auth");
const claimRoutes = require("./routes/claims");
const matchRoutes = require("./routes/matches");

const app = express();

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use("/api/items", itemRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/claims", claimRoutes);
app.use("/api/matches", matchRoutes);

const PORT = 3000;

connectDB()
    .then(() => {
        app.listen(PORT, () => {
            console.log(`FoundIt running at http://localhost:${PORT}`);
        });
    })
    .catch((error) => {
        console.log("Database connection failed:", error.message);
    });
