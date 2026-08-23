

import express from 'express'
import { login, me, register, updateProfile } from '../controllers/authController.js';
import { protect } from '../middleware/auth.js';

const router = express.Router();

// public routes
router.post("/register", register);
router.post("/login", login);
// private routes 
router.get("/me", protect, me);
router.put("/profile", protect, updateProfile)

export default router