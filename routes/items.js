const express = require("express");
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/database");
const { verifyToken, verifyAdmin } = require("../middleware/auth");

const router = express.Router();

// GET all items and search/filter items
router.get("/", async (req, res) => {
    try {
        const db = getDB();

        const { keyword, category, location, type } = req.query;

        let filter = {};

        if (keyword) {
            filter.$or = [
                { name: { $regex: keyword, $options: "i" } },
                { description: { $regex: keyword, $options: "i" } }
            ];
        }

        if (category) {
            filter.category = category;
        }

        if (location) {
            filter.location = { $regex: location, $options: "i" };
        }

        if (type) {
            filter.type = type;
        }

        const items = await db.collection("items")
            .find(filter)
            .sort({ _id: -1 })
            .toArray();

        res.status(200).json(items);

    } catch (error) {
        res.status(500).json({ message: "Failed to retrieve items" });
    }
});


// GET your own listings
router.get("/mine", verifyToken, async (req, res) => {
    try {
        const db = getDB();

        const items = await db.collection("items")
            .find({ userId: req.user.userId })
            .toArray();

        res.json(items);

    } catch (error) {
        res.status(500).json({
            message: "Could not retrieve your listings"
        });
    }
});


// ADMIN: GET all reports
router.get("/admin/all", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const db = getDB();

        const items = await db.collection("items")
            .find({})
            .sort({ createdAt: -1 })
            .toArray();

        res.status(200).json(items);

    } catch (error) {
        res.status(500).json({ message: "Could not retrieve all items" });
    }
});


// ADMIN: UPDATE an item's status
router.patch("/admin/:id/status", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID" });
        }

        if (!["Open", "Claimed", "Resolved"].includes(status)) {
            return res.status(400).json({ message: "Invalid status" });
        }

        const db = getDB();

        const result = await db.collection("items").updateOne(
            { _id: new ObjectId(req.params.id) },
            { $set: { status: status } }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({ message: "Item not found" });
        }

        res.status(200).json({ message: "Item status updated!" });

    } catch (error) {
        res.status(500).json({ message: "Could not update item status" });
    }
});


// ADMIN: GET dashboard statistics
router.get("/admin/stats", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const db = getDB();

        const totalItems = await db.collection("items").countDocuments();
        const lostItems = await db.collection("items").countDocuments({ type: "Lost" });
        const foundItems = await db.collection("items").countDocuments({ type: "Found" });
        const pendingClaims = await db.collection("claims").countDocuments({ status: "Pending" });
        const totalUsers = await db.collection("users").countDocuments();
        const claimedItems = await db.collection("items").countDocuments({ status: "Claimed" });

        res.status(200).json({
            totalItems,
            lostItems,
            foundItems,
            pendingClaims,
            totalUsers,
            claimedItems
        });

    } catch (error) {
        res.status(500).json({ message: "Could not retrieve dashboard statistics" });
    }
});


// SMART MATCH FINDER
router.get("/:id/matches", async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID" });
        }

        const db = getDB();
        const items = db.collection("items");

        const currentItem = await items.findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!currentItem) {
            return res.status(404).json({ message: "Item not found" });
        }

        // Find reports of the opposite type
        const oppositeType = currentItem.type === "Lost" ? "Found" : "Lost";

        const otherItems = await items.find({
            type: oppositeType,
            status: "Open"
        }).toArray();

        // Compare two text values
        function similarity(text1, text2) {
            const words1 = text1.toLowerCase().split(/\W+/).filter(Boolean);
            const words2 = text2.toLowerCase().split(/\W+/).filter(Boolean);

            if (words1.length === 0 || words2.length === 0) {
                return 0;
            }

            const commonWords = words1.filter(word => words2.includes(word));

            return commonWords.length / Math.max(words1.length, words2.length);
        }

        const matches = otherItems.map(item => {
            let score = 0;

            // Same category: 30 points
            if (item.category.toLowerCase() === currentItem.category.toLowerCase()) {
                score += 30;
            }

            // Similar item names: 30 points
            score += similarity(item.name, currentItem.name) * 30;

            // Similar descriptions: 20 points
            score += similarity(item.description, currentItem.description) * 20;

            // Same location: 15 points
            if (item.location.toLowerCase() === currentItem.location.toLowerCase()) {
                score += 15;
            }

            // Dates close to each other: 5 points
            const date1 = new Date(item.date);
            const date2 = new Date(currentItem.date);

            const difference = Math.abs(date1 - date2) / (1000 * 60 * 60 * 24);

            if (!isNaN(difference) && difference <= 3) {
                score += 5;
            }

            return {
                ...item,
                matchScore: Math.round(score)
            };
        });

        // Show the strongest matches first, with up to two results when candidates exist.
        const rankedMatches = matches.sort((a, b) => b.matchScore - a.matchScore);
        const qualifyingMatches = rankedMatches.filter(item => item.matchScore >= 25);
        const bestMatches = qualifyingMatches.length >= 2
            ? qualifyingMatches
            : rankedMatches.slice(0, 2);

        res.status(200).json({
            message: "Smart matching completed!",
            totalMatches: bestMatches.length,
            matches: bestMatches
        });

    } catch (error) {
        res.status(500).json({
            message: "Smart matching failed"
        });
    }
});


// GET one item using its ID
router.get("/:id", async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID" });
        }

        const db = getDB();

        const item = await db.collection("items").findOne({
            _id: new ObjectId(req.params.id)
        });

        if (!item) {
            return res.status(404).json({ message: "Item not found" });
        }

        res.status(200).json(item);

    } catch (error) {
        res.status(500).json({ message: "Something went wrong" });
    }
});


// POST a new lost/found report
router.post("/", verifyToken, async (req, res) => {
    try {
        const { name, type, category, description, location, date, imageUrl } = req.body;

        if (!name || !type || !category || !description || !location || !date) {
            return res.status(400).json({
                message: "Please fill in all required fields"
            });
        }

        if (!["Lost", "Found"].includes(type)) {
            return res.status(400).json({
                message: "Type must be Lost or Found"
            });
        }

        const newItem = {
            name,
            type,
            category,
            description,
            location,
            date,
            imageUrl: imageUrl || "",
            status: "Open",
            userId: req.user.userId,
            createdAt: new Date()
        };

        const db = getDB();

        const result = await db.collection("items").insertOne(newItem);

        res.status(201).json({
            message: "Item reported successfully!",
            itemId: result.insertedId,
            item: newItem
        });

    } catch (error) {
        res.status(500).json({ message: "Failed to report item" });
    }
});


// UPDATE your own report
router.patch("/:id", verifyToken, async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID" });
        }

        const allowedFields = [
            "name",
            "category",
            "description",
            "location",
            "date",
            "imageUrl"
        ];

        const updates = {};

        allowedFields.forEach(field => {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        });

        if (Object.keys(updates).length === 0) {
            return res.status(400).json({ message: "No valid fields to update" });
        }

        for (const field of ["name", "category", "description", "location", "date"]) {
            if (updates[field] !== undefined &&
                (typeof updates[field] !== "string" || !updates[field].trim())) {
                return res.status(400).json({ message: `${field} cannot be empty` });
            }
        }

        const db = getDB();

        const result = await db.collection("items").updateOne(
            {
                _id: new ObjectId(req.params.id),
                userId: req.user.userId
            },
            { $set: updates }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Item not found or you do not own this report"
            });
        }

        res.status(200).json({ message: "Your report was updated!" });

    } catch (error) {
        res.status(500).json({ message: "Could not update your report" });
    }
});


// DELETE your own report
router.delete("/:id", verifyToken, async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid item ID" });
        }

        const db = getDB();

        const result = await db.collection("items").deleteOne({
            _id: new ObjectId(req.params.id),
            userId: req.user.userId
        });

        if (result.deletedCount === 0) {
            return res.status(404).json({
                message: "Item not found or you do not own this report"
            });
        }

        res.status(200).json({ message: "Your report was deleted!" });

    } catch (error) {
        res.status(500).json({ message: "Could not delete your report" });
    }
});

module.exports = router;
