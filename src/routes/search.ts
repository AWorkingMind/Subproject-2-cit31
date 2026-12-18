import { hidesAdultContent } from "../services/users.js";
import { optionalAuth, requireAuth } from "../middleware/auth.js";
import { Router } from "express";
import {
    bestMatchSearch, exactMatchSearch, relatedWords, stringSearch, structuredSearch, weightedSearch, similarMovies} from "../data/search.js";
import { BadRequest } from "../middleware/errorHandler.js";
import { parsePagination, parsePositiveInteger, parseTconst, parseWordFilter } from "../validation.js";
import { MAX_DATABASE_LIMIT } from "../data/pagination.js";
import { toPage } from "./pagination.js";
import { toTitleReference, toWordReference } from "./dto.js";
export const searchRouter = Router();
export const wordSearchRouter = Router();

function parseWords(value: unknown): string[] {
    if (typeof value !== "string") {
        throw new BadRequest("words must contain at least one search word");
    }
    const words = value.split(",").map(word => word.trim()).filter(Boolean);
    if (words.length === 0) {
        throw new BadRequest("words must contain at least one search word");
    }
    return words;
}

wordSearchRouter.get("/exact", optionalAuth, async (req, res) => {
    const pagination = parsePagination(req.query);
    const rows = await exactMatchSearch(parseWords(req.query.words), pagination, await hidesAdultContent(res.locals.userId));
    res.json(toPage(req, rows, pagination, toTitleReference));
});

wordSearchRouter.get("/best", optionalAuth, async (req, res) => {
    const pagination = parsePagination(req.query);
    const rows = await bestMatchSearch(parseWords(req.query.words), pagination, await hidesAdultContent(res.locals.userId));
    res.json(toPage(req, rows, pagination, toTitleReference));
});

wordSearchRouter.get("/related", async (req, res) => {
    const words = parseWords(req.query.words);
    const word = parseWordFilter(req.query.word);
    const pagination = parsePagination(req.query, 10);
    const limit = parsePositiveInteger(req.query.limit, MAX_DATABASE_LIMIT, "limit");
    if (limit > MAX_DATABASE_LIMIT) {
        throw new BadRequest("limit must be a positive PostgreSQL integer");
    }
    const rows = await relatedWords(words, limit, word, pagination);
    const filters = { words: words.join(","), ...(req.query.limit === undefined ? {} : { limit: String(limit) }) };
    res.json(toPage(req, rows, pagination, row => toWordReference(row, "/api/word-search/related", filters)));
});

function parseSearchFilter(value: unknown, name: string): string | null {
    if (value === undefined) return null;
    if (typeof value !== "string") throw new BadRequest(`${name} must be a string`);
    return value.trim() || null;
}

searchRouter.get("/structured", requireAuth, async (req, res) => {
    const filters = {
        title: parseSearchFilter(req.query.title, "title"),
        plot: parseSearchFilter(req.query.plot, "plot"),
        character: parseSearchFilter(req.query.character, "character"),
        person: parseSearchFilter(req.query.person, "person"),
    };
    if (!Object.values(filters).some(Boolean)) {
        throw new BadRequest("At least one of title, plot, character or person is required");
    }

    const pagination = parsePagination(req.query);
    res.set("Cache-Control", "no-store");
    const rows = await structuredSearch(res.locals.userId, filters, pagination, await hidesAdultContent(res.locals.userId));
    res.json(toPage(req, rows, pagination, toTitleReference));
});

searchRouter.get("/titles", optionalAuth, async (req, res) => {
    const searchString = req.query.title;
    if (typeof searchString !== "string" || searchString.trim() === "") {
        throw new BadRequest("title must be a non-empty string");
    }

    const pagination = parsePagination(req.query);
    const { suggestion } = req.query;
    if (suggestion !== undefined && suggestion !== "true" && suggestion !== "false") {
        throw new BadRequest("suggestion must be true or false");
    }
    // Suggestions use the account preference without saving a search history entry.
    const hideAdult = await hidesAdultContent(res.locals.userId);
    const historyUserId = suggestion === "true" ? null : res.locals.userId ?? null;
    const results = await stringSearch(historyUserId, searchString, pagination, hideAdult);
    res.json(toPage(req, results, pagination, toTitleReference));
});

searchRouter.get("/weighted", optionalAuth, async (req, res) => {
    const words = parseWords(req.query.words);
    const pagination = parsePagination(req.query);
    const rows = await weightedSearch(words, pagination, await hidesAdultContent(res.locals.userId));
    res.json(toPage(req, rows, pagination, toTitleReference));
});

searchRouter.get<{ tconst: string }>("/similar/:tconst", optionalAuth, async (req, res) => {
    const tconst = parseTconst(req.params.tconst);
    const pagination = parsePagination(req.query);
    const limit = parsePositiveInteger(req.query.limit, MAX_DATABASE_LIMIT, "limit");
    if (limit > MAX_DATABASE_LIMIT) {
        throw new BadRequest("limit must be a positive PostgreSQL integer");
    }
    const results = await similarMovies(tconst, limit, pagination, await hidesAdultContent(res.locals.userId));
    res.json(toPage(req, results, pagination, toTitleReference));
});
