const express = require("express");
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/database");
const { verifyToken } = require("../middleware/auth");

const router = express.Router();

// Convert text into lowercase words
function getWords(text) {
    return text.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
}

// Calculate similarity between two items
function calculateMatch(item1, item2) {
    let score = 0;
    let reasons = [];

    // Compare categories
    if (item1.category.toLowerCase() === item2.category.toLowerCase()) {
        score += 30;
        reasons.push("Same category");
    }

    // Compare locations
    if (item1.location.toLowerCase() === item2.location.toLowerCase()) {
        score += 25;
        reasons.push("Same campus location");
    }

    // Compare item names
    const name1 = getWords(item1.name);
    const name2 = getWords(item2.name);

    const commonName = name1.filter(word => name2.includes(word));

    if (commonName.length > 0) {
        score += Math.min(30, commonName.length * 15);
        reasons.push("Similar item names");
    }

    // Compare descriptions
    const desc1 = getWords(item1.description);
    const desc2 = getWords(item2.description);

    const commonDescription = desc1.filter(word => desc2.includes(word));

    if (commonDescription.length > 0) {
        score += Math.min(15, commonDescription.length * 5);
        reasons.push("Similar descriptions");
    }

    return { score: Math.min(score, 100), reasons };
}


// GET possible matches for an item
router.get("/:itemId", verifyToken, async (req, res) => {
    try {
        if (!ObjectId.isValid(req.params.itemId)) {
            return res.status(400).json({ message: "Invalid item ID" });
        }

        const db = getDB();

        const item = await db.collection("items").findOne({
            _id: new ObjectId(req.params.itemId)
        });

        if (!item) {
            return res.status(404).json({ message: "Item not found" });
        }

        const oppositeType = item.type === "Lost" ? "Found" : "Lost";

        const possibleItems = await db.collection("items")
            .find({
                type: oppositeType,
                status: "Open"
            })
            .toArray();

        const matches = possibleItems.map(possibleItem => {
            const result = calculateMatch(item, possibleItem);

            return {
                item: possibleItem,
                score: result.score,
                reasons: result.reasons
            };
        });

        const bestMatches = matches
            .filter(match => match.score > 0)
            .sort((a, b) => b.score - a.score);

        res.json({
            message: "Smart matching completed!",
            searchedItem: item.name,
            matches: bestMatches
        });

    } catch (error) {
        res.status(500).json({ message: "Matching failed" });
    }
});

module.exports = router;