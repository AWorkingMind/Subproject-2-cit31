import type { UserChanges, UserProfileRow } from '../types/User.js';
import { findUserById, changeUser, deleteUser } from '../data/users.js';
import { ApiError } from '../middleware/errorHandler.js';

export function userDto(user: UserProfileRow) {
  const uri = `/api/users/${user.user_id}`;
  return {
    uri,
    username: user.username,
    hideAdultContent: user.hide_adult_content,
    bookmarksUri: '/api/bookmarks',
    searchHistoryUri: '/api/history/search',
    ratingHistoryUri: '/api/history/ratings'
  }; // Kun det som frontend må se, aldrig password_hash
}

export async function getUser(id: number) {
  const user = await findUserById(id);
  if (!user) throw new ApiError(404, 'User not found');
  return userDto(user);
}

export async function hidesAdultContent(userId: number | undefined): Promise<boolean> {
  if (userId === undefined) return false;
  return (await getUser(userId)).hideAdultContent;
}

export async function updateUser(id: number, changes: UserChanges) {
  const user = await changeUser(id, changes);
  if (!user) throw new ApiError(404, 'User not found');
  return userDto(user);
}

export async function removeUser(id: number) {
  if (!await deleteUser(id)) throw new ApiError(404, 'User not found');
}
