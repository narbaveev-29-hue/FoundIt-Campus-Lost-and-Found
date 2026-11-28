
const express = require("express");
const { ObjectId } = require("mongodb");
const { getDB } = require("../config/database");
const { verifyToken, verifyAdmin } = require("../middleware/auth");

const router = express.Router();

// Submit a claim
router.post("/", verifyToken, async (req, res) => {
    try {
        const { itemId, message } = req.body;

        if (!ObjectId.isValid(itemId)) {
            return res.status(400).json({ message: "Invalid item ID" });
        }

        const db = getDB();

        const item = await db.collection("items").findOne({
            _id: new ObjectId(itemId)
        });

        if (!item || item.type !== "Found" || item.status !== "Open") {
            return res.status(404).json({
                message: "Found item is not available for claiming"
            });
        }

        if (item.userId === req.user.userId) {
            return res.status(403).json({
                message: "You cannot claim your own listing"
            });
        }

        const existingClaim = await db.collection("claims").findOne({
            itemId: new ObjectId(itemId),
            claimantId: req.user.userId,
            status: "Pending"
        });

        if (existingClaim) {
            return res.status(409).json({
                message: "You have already submitted a claim"
            });
        }

        const claim = {
            itemId: new ObjectId(itemId),
            itemName: item.name,
            claimantId: req.user.userId,
            claimantName: req.user.name,
            message: message || "",
            status: "Pending",
            createdAt: new Date()
        };

        await db.collection("claims").insertOne(claim);

        res.status(201).json({
            message: "Claim submitted successfully!"
        });

    } catch (error) {
        res.status(500).json({ message: "Claim submission failed" });
    }
});


// View your own claims
router.get("/mine", verifyToken, async (req, res) => {
    try {
        const db = getDB();

        const claims = await db.collection("claims")
            .find({ claimantId: req.user.userId })
            .sort({ createdAt: -1 })
            .toArray();

        res.json(claims);

    } catch (error) {
        res.status(500).json({ message: "Could not retrieve claims" });
    }
});


// Admin: view all claims
router.get("/", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const db = getDB();

        const claims = await db.collection("claims")
            .find()
            .sort({ createdAt: -1 })
            .toArray();

        res.json(claims);

    } catch (error) {
        res.status(500).json({ message: "Could not retrieve claims" });
    }
});


// Admin: approve or reject a claim
router.patch("/:id/status", verifyToken, verifyAdmin, async (req, res) => {
    try {
        const { status } = req.body;

        if (!ObjectId.isValid(req.params.id)) {
            return res.status(400).json({ message: "Invalid claim ID" });
        }

        if (!["Approved", "Rejected"].includes(status)) {
            return res.status(400).json({
                message: "Status must be Approved or Rejected"
            });
        }

        const db = getDB();

        const result = await db.collection("claims").updateOne(
            { _id: new ObjectId(req.params.id), status: "Pending" },
            { $set: { status, reviewedAt: new Date() } }
        );

        if (result.matchedCount === 0) {
            return res.status(404).json({
                message: "Pending claim not found"
            });
        }

        if (status === "Approved") {
            const claim = await db.collection("claims").findOne({
                _id: new ObjectId(req.params.id)
            });

            await db.collection("items").updateOne(
                { _id: claim.itemId },
                { $set: { status: "Claimed" } }
            );
        }

        res.json({ message: `Claim ${status.toLowerCase()} successfully!` });

    } catch (error) {
        res.status(500).json({ message: "Could not update claim" });
    }
});

module.exports = router;
