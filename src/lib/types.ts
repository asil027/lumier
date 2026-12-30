export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  image_url: string;
  sort_order: number;
  is_active: number;
  product_count?: number;
}

export interface ProductImage {
  id: number;
  product_id: number;
  image_url: string;
  alt_text: string;
  sort_order: number;
}

export interface ProductVariant {
  id: number;
  product_id: number;
  shade_name: string;
  hex_color: string;
  stock: number;
  price_adjustment_pkr: number;
}

export interface Product {
  id: number;
  category_id: number;
  category_name?: string;
  category_slug?: string;
  name: string;
  slug: string;
  short_description: string;
  description: string;
  price_pkr: number;
  discount_price_pkr: number | null;
  stock: number;
  sku: string;
  is_bestseller: number;
  is_new_arrival: number;
  is_featured: number;
  is_published: number;
  rating_avg: number;
  rating_count: number;
  created_at: string;
  updated_at: string;
  images: ProductImage[];
  variants: ProductVariant[];
}

export interface OpeningHour {
  id: number;
  day_name: string;
  sort_order: number;
  open_time: string;
  close_time: string;
  is_closed: number;
}

export interface StoreSettings {
  id: number;
  store_name: string;
  logo_url: string;
  address: string;
  city: string;
  contact_number: string;
  whatsapp_number: string;
  email: string;
  google_maps_url: string;
  instagram_url: string;
  facebook_url: string;
  tiktok_url: string;
  youtube_url: string;
  shipping_charge_pkr: number;
  free_shipping_threshold_pkr: number;
  currency_code: string;
  currency_symbol: string;
  timezone: string;
  enable_online_payment: number;
  online_payment_instructions: string;
  show_approved_reviews_on_product: number;
  updated_at: string;
}

export interface FooterPolicyLink {
  label: string;
  slug: string;
  content: string;
}

export interface HomepageContent {
  id: number;
  announcement_text: string;
  announcement_enabled: number;
  hero_eyebrow: string;
  hero_heading: string;
  hero_subtitle: string;
  hero_cta_text: string;
  hero_cta_link: string;
  hero_image_url: string;
  video_heading: string;
  video_subheading: string;
  video_url: string;
  video_poster_url: string;
  video_highlights: string[];
  promo_eyebrow: string;
  promo_heading: string;
  promo_description: string;
  promo_cta_text: string;
  promo_cta_link: string;
  promo_image_url: string;
  bestsellers_title: string;
  bestsellers_subtitle: string;
  new_arrivals_title: string;
  new_arrivals_subtitle: string;
  about_heading: string;
  about_body: string;
  footer_tagline: string;
  footer_policies: FooterPolicyLink[];
  updated_at: string;
}

export interface CartItem {
  id: number;
  product_id: number;
  variant_id: number | null;
  quantity: number;
  product_name: string;
  product_slug: string;
  image_url: string;
  shade_name: string | null;
  hex_color: string | null;
  unit_price_pkr: number;
  stock_available: number;
}

export interface Review {
  id: number;
  product_id: number;
  product_name?: string;
  product_slug?: string;
  customer_name: string;
  customer_email: string;
  rating: number;
  title: string;
  comment: string;
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Processing'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export interface OrderItem {
  id: number;
  order_id: number;
  product_id: number | null;
  product_name: string;
  product_image: string;
  shade_name: string;
  unit_price_pkr: number;
  quantity: number;
  line_total_pkr: number;
}

export interface Order {
  id: number;
  order_number: string;
  customer_id: number | null;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  shipping_address: string;
  city: string;
  postal_code: string;
  notes: string;
  payment_method: 'cod' | 'online_card' | 'bank_transfer';
  payment_status: string;
  subtotal_pkr: number;
  shipping_pkr: number;
  total_pkr: number;
  status: OrderStatus;
  created_at: string;
  updated_at: string;
  items?: OrderItem[];
}

export interface Customer {
  id: number;
  full_name: string;
  email: string;
  phone: string;
  default_address: string;
  default_city: string;
  created_at: string;
  is_guest?: number;
  order_count?: number;
  total_spent_pkr?: number;
}
