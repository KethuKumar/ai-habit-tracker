

import express from 'express'
import { protect } from '../middleware/auth.js';
import { archiveHabit, createHabit, deleteHabit, getHabit, updateHabit } from '../controllers/habitController.js';

const router = express.Router();

router.use(protect)
router.get("/", getHabit)
router.post("/", createHabit)
router.put("/:id", updateHabit)
router.delete("/:id", deleteHabit)
router.put("/:id/archive", archiveHabit) // for toggling the archive file

export default router;