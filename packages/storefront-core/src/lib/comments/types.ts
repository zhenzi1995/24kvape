export interface CommentItem {
  id: string;
  product_id: string;
  user_id: string;
  rating: number;
  content: string;
  media_links: string[];
  likes?: number;
  date_created: string;
  product_sku?: string;
  user_email?: string;
}

export interface CommentsPage {
  items: CommentItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CommentStats {
  sku: string;
  avgRating: number;
  count: number;
}

export interface CommentAiSummary {
  sku: string;
  avgScore: number;
  summaries: string[];
}

export interface SubmitCommentInput {
  productSku: string;
  rating: number;
  content: string;
  mediaLinks?: string[];
}
