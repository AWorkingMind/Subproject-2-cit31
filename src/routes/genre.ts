import { Router } from "express";
import { getGenres } from "../data/genre.js";

const router = Router();

router.get("/", async (req, res, next) => {
try {
    const genre = await getGenres();
    res.status(200).json(genre);
} catch (err) {
    next(err);
}

})
export default router;