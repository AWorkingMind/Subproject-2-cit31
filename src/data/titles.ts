import { pool } from "../db.js";
import { queryPage } from "./pagination.js";
import type { Pagination } from "../types/Pagination.js";
import type { CreditDetailsRow } from "../types/CreditDetailsRow.js";
import type { PopularActorRow } from "../types/PopularActorRow.js";
import type { TitleDetailsRow } from "../types/TitleDetailsRow.js";

export function findPopularActors(tconst: string, pagination: Pagination) {
    return queryPage<PopularActorRow>(
        `SELECT nconst, "primaryName", name_rating FROM public.popular_actors($1) ORDER BY name_rating DESC NULLS LAST, "primaryName", nconst`,
        [tconst],
        pagination
    );
}

export function findTitleCredits(tconst: string, pagination: Pagination) {
    return queryPage<CreditDetailsRow>(
        `SELECT c.*, p."primaryName"
         FROM public.credit AS c
         LEFT JOIN public.person AS p ON p.nconst = c.nconst
         WHERE c.tconst = $1
         ORDER BY c.ordering, c.id`,
        [tconst],
        pagination
    );
}

const titleDetailsQuery = `SELECT t.*, tt.type AS "titleTypeName",
                COALESCE(tg.genres, ARRAY[]::text[]) AS genres,
                tr."averageRating"::double precision AS "averageRating",
                COALESCE(tr."numVotes", 0) AS "numVotes"
         FROM public.title AS t
         JOIN public.title_type AS tt ON t."titleType" = tt.id
         LEFT JOIN public.title_rating AS tr ON tr.tconst = t.tconst
         LEFT JOIN LATERAL (
             SELECT
                    array_agg(DISTINCT g.name::text ORDER BY g.name::text) AS genres
             FROM public.title_genre
             JOIN public.genre AS g ON title_genre.genre_id = g.id
             WHERE title_genre.tconst = t.tconst
         ) AS tg ON true`;

export async function findTitle(tconst: string): Promise<TitleDetailsRow | undefined> {
    const result = await pool.query<TitleDetailsRow>(
        `${titleDetailsQuery} WHERE t.tconst = $1`,
        [tconst]
    );
    return result.rows[0];
}

export function findTitles(pagination: Pagination, ranking?: 'movie' | 'tv' | 'trending') {
    if (ranking === 'trending') {
        return queryPage<TitleDetailsRow>(
            `${titleDetailsQuery} JOIN (
                SELECT tconst, count(*) AS rating_count FROM public.rating_history
                WHERE rated_at >= NOW() - INTERVAL '7 days'
                GROUP BY tconst ORDER BY rating_count DESC, tconst LIMIT 10
            ) AS activity ON activity.tconst = t.tconst
            ORDER BY activity.rating_count DESC, t.tconst`,
            [], pagination
        );
    }
    if (ranking) {
        const types = ranking === 'movie' ? ['movie'] : ['tvSeries', 'tvMiniSeries'];
        return queryPage<TitleDetailsRow>(
            `${titleDetailsQuery} WHERE tt.type = ANY($1::text[]) AND tr."averageRating" IS NOT NULL ORDER BY tr."averageRating" DESC, t.tconst`,
            [types], pagination
        );
    }
    return queryPage<TitleDetailsRow>(`${titleDetailsQuery} ORDER BY t.tconst`, [], pagination);
}

type EpisodeDetailsRow = TitleDetailsRow & {
    seasonNumber: number | null;
    episodeNumber: number | null;
};

export async function findTitleEpisodes(tconst: string): Promise<EpisodeDetailsRow[]> {
    const result = await pool.query<EpisodeDetailsRow>(
        `${titleDetailsQuery.replace('SELECT t.*,', 'SELECT t.*, e."seasonNumber", e."episodeNumber",')}
         JOIN public.title_episode AS e ON e.tconst = t.tconst
         WHERE e.parenttconst = $1
         ORDER BY e."seasonNumber" NULLS LAST, e."episodeNumber" NULLS LAST, e.tconst`,
        [tconst]
    );
    return result.rows;
}
