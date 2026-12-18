// Apply to rows from a SQL function before ORDER BY and pagination.
// A person bookmark has no tconst, so it remains visible.
export function titleFilter(hideAdult: boolean) {
    return hideAdult ? ` AS result
        WHERE NOT EXISTS (
            SELECT 1 FROM public.title t
            WHERE t.tconst = result.tconst AND t."isAdult" IS TRUE
        )` : "";
}
