export type Restaurant = {
  id: string;
  name: string;
  city: string;
  area: string;
  address: string;
  lat: number | null;
  lng: number | null;
  phone: string;
  email: string | null;
  description: string;
  price_per_person: number | null;
  hours: string | null;
  website: string | null;
  source_urls: string[];
  verified: boolean;
  amenities: string;
  categories: string[];
  images: string[];
  status: "active" | "inactive";
  created_at: string;
};

export type Offer = {
  id: string;
  restaurant_id: string;
  title: string;
  discount_percent: number;
  min_bill: number;
  max_discount: number;
  start_date: string;
  end_date: string | null;
  available_days: string;
  terms: string;
  status: "active" | "paused";
  published_at: string;
};

export type MenuItem = {
  id: string;
  restaurant_id: string;
  name: string;
  category: string;
  price: number;
  photo_url: string | null;
  description: string | null;
  available: boolean;
};

export type Review = {
  id: string;
  restaurant_id: string;
  user_id: string | null;
  author_name: string;
  rating: number;
  body: string;
  reply: string | null;
  created_at: string;
};

export type VoucherStatus = "awaiting" | "verified" | "expired";

export type Voucher = {
  id: string;
  code: string;
  user_id: string | null;
  restaurant_id: string;
  offer_id: string | null;
  diner_name: string;
  status: VoucherStatus;
  discount_percent: number;
  max_discount: number;
  min_bill: number;
  bill_amount: number | null;
  saving: number | null;
  issued_at: string;
  expires_at: string;
  verified_at: string | null;
};

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  phone: string | null;
  role: "diner" | "admin";
  status: "active" | "suspended";
};

export type StaffMembership = {
  id: string;
  restaurant_id: string;
  email: string;
  full_name: string;
  status: "active" | "suspended";
};

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string };

/** A restaurant the diner opened, with the time in ms. */
export type View = { id: string; at: number };

/** Average published diner rating for a restaurant. */
export type Rating = { avg: number; count: number };
