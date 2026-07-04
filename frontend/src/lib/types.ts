export interface User {
  id: number;
  email: string;
  phone: string | null;
  nickname: string;
  avatar: string | null;
  bio: string | null;
  email_verified: boolean;
  role: "tenant" | "landlord" | "both";
  status: number;
  created_at: string;
}

export interface TokenPayload {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Listing {
  id: number;
  user_id: number;
  title: string;
  description: string | null;
  city: string;
  district: string | null;
  address_detail: string | null;
  longitude: number | null;
  latitude: number | null;
  house_type: string | null;
  room_type: string | null;
  min_rent_months: number;
  is_short_term: boolean;
  price: number | null;
  images: string[] | null;
  video: string | null;
  is_rented: boolean;
  views: number;
  distance_m: number | null;
  created_at: string;
  updated_at: string;
}

export interface ListingListResponse {
  items: Listing[];
  total: number;
}

export interface Conversation {
  id: number;
  listing_id: number;
  buyer_id: number;
  seller_id: number;
  last_message: string | null;
  last_time: string;
  unread_count: number;
}

export interface ChatMessage {
  id: number;
  conversation_id: number;
  sender_id: number;
  receiver_id: number;
  content: string;
  content_type: number;
  is_read: boolean;
  created_at: string;
}

export interface STSResponse {
  _mock?: boolean;
  host?: string;
  object_key?: string;
  access_key_id?: string;
  policy?: string;
  signature?: string;
  expire?: number;
  upload_url?: string;
}
