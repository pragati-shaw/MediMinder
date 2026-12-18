import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { z } from "zod";
import User from "../models/User.js";

const registerSchema = z.object({
    name: z.string().trim().min(1, "Name is required").max(100),
    email: z.string().trim().email("Enter a valid email"),
    password: z
        .string()
        .min(8, "Password must be at least 8 characters")
        .max(128)
        .regex(/[A-Z]/, "Password needs an uppercase letter")
        .regex(/[a-z]/, "Password needs a lowercase letter")
        .regex(/[0-9]/, "Password needs a number")
        .regex(/[^A-Za-z0-9]/, "Password needs a special character"),
});

const loginSchema = z.object({
    email: z.string().trim().email("Enter a valid email"),
    password: z.string().min(1, "Password is required"),
});

function signToken(user) {
    return jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, { expiresIn: "7d" });
}

export async function register(req, res, next) {
    try {
        const { name, email, password } = registerSchema.parse(req.body);
        const passwordHash = await bcrypt.hash(password, 12);
        const user = await User.create({ name, email, passwordHash });
        res.status(201).json({ token: signToken(user), user: user.toSafeJSON() });
    } catch (err) {
        next(err);
    }
}

export async function login(req, res, next) {
    try {
        const { email, password } = loginSchema.parse(req.body);
        const user = await User.findOne({ email: email.toLowerCase() });

        // Same message for "no such email" and "wrong password", so attackers can't tell which emails exist
        const ok = user && (await bcrypt.compare(password, user.passwordHash));
        if (!ok) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        res.json({ token: signToken(user), user: user.toSafeJSON() });
    } catch (err) {
        next(err);
    }
}

export async function me(req, res, next) {
    try {
        const user = await User.findById(req.userId);
        if (!user) return res.status(404).json({ message: "User not found" });
        res.json({ user: user.toSafeJSON() });
    } catch (err) {
        next(err);
    }
}