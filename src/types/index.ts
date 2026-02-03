export interface Note {
  id: string;
  title: string;
  content: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  folder_id?: string;
  is_favorite?: boolean;
}

export interface User {
  id: string;
  email: string;
  user_metadata?: {
    full_name?: string;
    avatar_url?: string;
  };
}

export interface Folder {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
  color?: string;
}
