import { pool } from "../db.js";
import type { GenreDTO } from "../types/genreDtos.ts";

export async function getGenres(): Promise<GenreDTO[]>{
const result = await pool.query('SELECT * FROM public.genre;')

    return result.rows;
}