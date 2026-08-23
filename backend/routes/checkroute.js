

import express from "express"
import { checkRoute } from "../controllers/check.js"

const router = express.Router()

router.get("/check-route", checkRoute)

export default router
