import { Router } from "express";
import { pool } from "../db.js";

export const genresRouter = Router();

genresRouter.get("/", async (_req, res, next) => {
    try {
        const { rows } = await pool.query("SELECT id, name FROM public.genre ORDER BY name, id");
        res.json(rows);
    } catch (error) {
        next(error);
    }
});
