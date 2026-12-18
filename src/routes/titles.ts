import { Router } from "express";
import { findPopularActors, findTitle, findTitleCredits, findTitles } from "../data/titles.js";
import { optionalAuth } from "../middleware/auth.js";
import { hidesAdultContent } from "../services/users.js";
import { ApiError, NotFound } from "../middleware/errorHandler.js";
import { toCreditDto, toPersonReference, toTitleDto } from "./dto.js";
import { parsePagination, parseTconst } from "../validation.js";
import { toPage } from "./pagination.js";

const router = Router();
router.use(optionalAuth);
const DEFAULT_TITLE_PAGE_SIZE = 10;
const MAX_TITLE_PAGE_SIZE = 50;

router.get("/", async (req, res) => {
    const pagination = parsePagination(req.query, DEFAULT_TITLE_PAGE_SIZE, MAX_TITLE_PAGE_SIZE);

    const result = await findTitles(pagination, await hidesAdultContent(res.locals.userId));
    res.json(toPage(req, result, pagination, toTitleDto));
});

router.get("/:tconst", async (req, res) => {
    const tconst = parseTconst(req.params.tconst);
    const title = await visibleTitle(tconst, res.locals.userId);

    const dto = toTitleDto(title);

    res.status(200).json(dto);
});

router.get("/:tconst/credits", async (req, res) => {
    const tconst = parseTconst(req.params.tconst);
    const pagination = parsePagination(req.query);
    await visibleTitle(tconst, res.locals.userId);

    const credits = await findTitleCredits(tconst, pagination);
    res.json(toPage(req, credits, pagination, toCreditDto));
});

router.get("/:tconst/actors", async (req, res) => {
    const tconst = parseTconst(req.params.tconst);
    const pagination = parsePagination(req.query);
    await visibleTitle(tconst, res.locals.userId);

    const rows = await findPopularActors(tconst, pagination);
    res.json(toPage(req, rows, pagination, toPersonReference));
});

async function visibleTitle(tconst: string, userId: number | undefined) {
    const title = await findTitle(tconst);
    if (!title) throw new NotFound("Title not found");
    if (title.isAdult && await hidesAdultContent(userId)) {
        throw new ApiError(403, "This title is hidden by your content preference.");
    }
    return title;
}

export default router;
