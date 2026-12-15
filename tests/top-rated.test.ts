import { afterEach, expect, it, vi } from 'vitest'
import request from 'supertest'
import app from '../src/app.js'
import { pool } from '../src/db.js'

afterEach(() => vi.restoreAllMocks())

it.each([
  ['movie', ['movie']],
  ['tv', ['tvSeries', 'tvMiniSeries']],
])('henter højest ratede titler for %s', async (ranking, types) => {
  const query = vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] } as never)
  const response = await request(app).get('/api/titles').query({ ranking, page: 1, pageSize: 10 }).expect(200)
  expect(response.body.items).toEqual([])
  expect(response.body.ranking).toBe(ranking)
  expect(query).toHaveBeenCalledWith(
    expect.stringContaining('WHERE tt.type = ANY($1::text[]) AND tr."averageRating" IS NOT NULL ORDER BY tr."averageRating" DESC, t.tconst'),
    [types, 11, 0],
  )
})

it('afviser ugyldig rangering før databasekald', async () => {
  const query = vi.spyOn(pool, 'query')
  await request(app).get('/api/titles?ranking=invalid').expect(400)
  expect(query).not.toHaveBeenCalled()
})

it('bevarer den almindelige titelliste', async () => {
  const query = vi.spyOn(pool, 'query').mockResolvedValue({ rows: [] } as never)
  const response = await request(app).get('/api/titles').expect(200)
  expect(response.body.ranking).toBeUndefined()
  expect(query).toHaveBeenCalledWith(expect.stringContaining('ORDER BY t.tconst'), [11, 0])
})

it('bevarer rangering i sidelinks', async () => {
  const rows = ['tt0000001', 'tt0000002', 'tt0000003'].map((tconst) => ({
    tconst, titleTypeName: 'movie', primaryTitle: tconst, originalTitle: null,
    startYear: null, endYear: null, runtimeMinutes: null, plot: null, poster: null,
    genres: [], averageRating: 9, numVotes: 1,
  }))
  const query = vi.spyOn(pool, 'query').mockResolvedValue({ rows } as never)
  const response = await request(app).get('/api/titles?ranking=movie&page=2&pageSize=1').expect(200)
  expect(response.body.items[0].uri).toBe('/api/titles/tt0000002')
  expect(new URL(response.body.prevPageUri).searchParams.get('ranking')).toBe('movie')
  expect(new URL(response.body.nextPageUri).searchParams.get('page')).toBe('3')
  expect(query).toHaveBeenCalledWith(expect.any(String), [['movie'], 3, 0])
})
