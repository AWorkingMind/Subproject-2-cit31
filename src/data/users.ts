import type { PoolClient } from 'pg';
import { pool } from '../db.js';
import type { User, UserChanges, UserProfileRow } from '../types/User.js';

export async function findUserByName(username: string): Promise<User | undefined> {
  const { rows } = await pool.query<User>(
    'SELECT user_id, username, password_hash, hide_adult_content FROM users WHERE username = $1',
    [username]); // $1 holder brugerens tekst adskilt fra SQL
  return rows[0];
}

// Bruges af registreringen, så tjek og oprettelse kan være samme transaktion.
export async function findUserByNameOn(
  client: PoolClient, username: string): Promise<User | undefined> {
  const { rows } = await client.query<User>(
    'SELECT user_id, username, password_hash, hide_adult_content FROM users WHERE username = $1',
    [username]);
  return rows[0];
}

export async function findUserById(id: number): Promise<UserProfileRow | undefined> {
  const { rows } = await pool.query<UserProfileRow>(
    'SELECT user_id, username, hide_adult_content FROM users WHERE user_id = $1', [id]);
  return rows[0];
}

export async function findUserByIdOn(
  client: PoolClient, id: number): Promise<User | undefined> {
  const { rows } = await client.query<User>(
    'SELECT user_id, username, password_hash, hide_adult_content FROM users WHERE user_id = $1', [id]);
  return rows[0];
}

export async function createUserOn(client: PoolClient, username: string, hash: string): Promise<number> {
  const { rows } = await client.query<{ user_id: number }>(
    'SELECT create_user($1, $2) AS user_id', [username, hash]);
  return rows[0]!.user_id;
}

export async function changeUser(id: number, changes: UserChanges): Promise<UserProfileRow | undefined> {
  // Behold felter, som ikke blev sendt med PATCH.
  const { rows } = await pool.query<UserProfileRow>(
    `UPDATE users
     SET username = COALESCE($2, username),
         hide_adult_content = COALESCE($3, hide_adult_content)
     WHERE user_id = $1
     RETURNING user_id, username, hide_adult_content`,
    [id, changes.username ?? null, changes.hideAdultContent ?? null]);
  return rows[0]; // undefined hvis brugeren ikke findes
}

export async function deleteUser(id: number): Promise<boolean> {
  const result = await pool.query('DELETE FROM users WHERE user_id = $1', [id]);
  return result.rowCount === 1; // Framework-tabeller bruger ON DELETE CASCADE
}
