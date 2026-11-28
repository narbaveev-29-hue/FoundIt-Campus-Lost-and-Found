const jwt = require("jsonwebtoken");

const JWT_SECRET = process.env.JWT_SECRET || "foundit_dev_secret_change_before_deployment";

function verifyToken(req, res, next) {
    const token = req.headers.authorization;

    if (!token || !token.startsWith("Bearer ")) {
        return res.status(401).json({
            message: "Please login first"
        });
    }

    try {
        const actualToken = token.split(" ")[1];

        const decoded = jwt.verify(actualToken, JWT_SECRET);

        req.user = decoded;

        next();

    } catch (error) {
        res.status(401).json({
            message: "Invalid or expired token"
        });
    }
}

function verifyAdmin(req, res, next) {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Admin access only"
        });
    }

    next();
}

module.exports = { verifyToken, verifyAdmin };
