import jwt from "jsonwebtoken";

// Protects routes. The client must send: Authorization: Bearer <token>
export function requireAuth(req, res, next) {
    const header = req.headers.authorization || "";
    const token = header.startsWith("Bearer ") ? header.slice(7) : null;

    if (!token) {
        return res.status(401).json({ message: "Please log in first" });
    }

    try {
        const payload = jwt.verify(token, process.env.JWT_SECRET);
        req.userId = payload.sub; // the user's id, saved in the token at login
        next();
    } catch {
        return res.status(401).json({ message: "Your session has expired. Please log in again." });
    }
}