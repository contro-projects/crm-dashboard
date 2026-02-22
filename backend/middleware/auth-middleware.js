import jwt from "jsonwebtoken";
import User from "../models/user-model.js";
import { ENV } from "../lib/env.js";

// Verify access token and attach user to request
export const protectRoute = async (req, res, next) => {
    try {
        const accessToken = req.cookies.accessToken;

        if (!accessToken) {
            return res.status(401).json({ message: "Unauthorized - No access token provided" });
        }

        try {
            const decoded = jwt.verify(accessToken, ENV.ACCESS_TOKEN_SECRET);
            const user = await User.findById(decoded.userId).select("-password");

            if (!user) {
                return res.status(401).json({ message: "User not found" });
            }

            if (!user.isActive) {
                return res.status(403).json({ message: "Account deactivated" });
            }

            req.user = user;
            next();
        } catch (error) {
            if (error.name === "TokenExpiredError") {
                return res.status(401).json({ message: "Unauthorized - Access token expired" });
            }
            throw error;
        }
    } catch (error) {
        console.log("Error in protectRoute middleware:", error.message);
        return res.status(401).json({ message: "Unauthorized - Invalid access token" });
    }
};

// Restrict to admin role only (must run after protectRoute)
export const adminRoute = (req, res, next) => {
    if (req.user && req.user.role === "admin") {
        next();
    } else {
        return res.status(403).json({ message: "Access denied - Admin only" });
    }
};

// Verify the requesting user owns the project (or is admin)
export const projectOwnerRoute = async (req, res, next) => {
    try {
        const { projectId } = req.params;

        const Project = (await import("../models/project-model.js")).default;
        const project = await Project.findById(projectId);

        if (!project) {
            return res.status(404).json({ message: "Project not found" });
        }

        const isOwner = project.owner.toString() === req.user._id.toString();
        const isAdmin = req.user.role === "admin";

        if (!isOwner && !isAdmin) {
            return res.status(403).json({ message: "Access denied - Not project owner" });
        }

        req.project = project;
        next();
    } catch (error) {
        return res.status(500).json({ message: "Server error", error: error.message });
    }
};