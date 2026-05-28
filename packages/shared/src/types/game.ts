export interface Game {
  id: number;
  app_name: string;
  app_package_name: string | null;
  app_store_id: string | null;
  platform: 'ios' | 'android' | 'all';
  status: number;
  created_at: Date;
  updated_at: Date;
}

export interface CreateGameInput {
  app_name: string;
  app_package_name?: string;
  app_store_id?: string;
  platform?: 'ios' | 'android' | 'all';
}

export interface UpdateGameInput extends Partial<CreateGameInput> {
  status?: number;
}
