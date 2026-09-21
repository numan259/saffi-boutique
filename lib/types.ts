export interface Product {
  source_folder?: string;
  home_featured?: boolean;
  collection_visible?: boolean;
  slug: string;
  name: string;
  price_usd: number;
  category: string;
  fabric: string;
  description: string;
  images: string[];
  available_sizes: string[];
  custom_available: boolean;
  customisable: string[];
  production_days: number;
  accent: string;
}
