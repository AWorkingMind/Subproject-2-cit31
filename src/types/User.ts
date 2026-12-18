export interface UserProfileRow {
  user_id: number;
  username: string;
  hide_adult_content: boolean;
}

export interface User extends UserProfileRow {
  password_hash: string;
}

export interface UserChanges {
  username?: string;
  hideAdultContent?: boolean;
}
