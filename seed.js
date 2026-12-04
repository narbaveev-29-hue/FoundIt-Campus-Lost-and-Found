const path = require("path");

require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const { connectDB, getDB, closeDB } = require("./config/database");

async function addSampleItems() {
    try {
        await connectDB();

        const db = getDB();
        const items = db.collection("items");

        // Check whether sample items already exist
        const count = await items.countDocuments();

        if (count > 0) {
            console.log("Sample items already exist!");
            return;
        }

        const sampleItems = [
            {
                name: "Blue Water Bottle",
                type: "Lost",
                category: "Bottle",
                description: "Blue steel water bottle",
                location: "Library",
                date: "2026-11-27",
                status: "Open"
            },
            {
                name: "Blue Steel Bottle",
                type: "Found",
                category: "Bottle",
                description: "Blue water bottle found on a library desk",
                location: "Library",
                date: "2026-11-27",
                status: "Open"
            },
            {
                name: "Black Wallet",
                type: "Lost",
                category: "Accessories",
                description: "Black wallet with student ID",
                location: "Cafeteria",
                date: "2026-11-26",
                status: "Open"
            },
            {
                name: "Black Leather Wallet",
                type: "Found",
                category: "Accessories",
                description: "Black wallet found near cafeteria",
                location: "Cafeteria",
                date: "2026-11-26",
                status: "Open"
            },
            {
                name: "Scientific Calculator",
                type: "Lost",
                category: "Electronics",
                description: "Casio scientific calculator",
                location: "Computer Lab",
                date: "2026-11-25",
                status: "Open"
            },
            {
                name: "Casio Calculator",
                type: "Found",
                category: "Electronics",
                description: "Scientific calculator found in computer lab",
                location: "Computer Lab",
                date: "2026-11-25",
                status: "Open"
            },
            {
                name: "Grey Hoodie",
                type: "Lost",
                category: "Clothing",
                description: "Grey hoodie with a front pocket",
                location: "Sports Ground",
                date: "2026-11-24",
                status: "Open"
            },
            {
                name: "Wireless Earbuds",
                type: "Found",
                category: "Electronics",
                description: "White wireless earbuds in a case",
                location: "Auditorium",
                date: "2026-11-24",
                status: "Open"
            },
            {
                name: "Student ID Card",
                type: "Lost",
                category: "Documents",
                description: "College identification card",
                location: "Main Block",
                date: "2026-11-23",
                status: "Open"
            },
            {
                name: "Red Notebook",
                type: "Found",
                category: "Stationery",
                description: "Red notebook found in classroom",
                location: "Main Block",
                date: "2026-11-23",
                status: "Open"
            }
        ];

        await items.insertMany(sampleItems);

        console.log("10 sample items added successfully!");

    } catch (error) {
        console.log("Error:", error.message);
    } finally {
        await closeDB();
    }
}

addSampleItems();
