/**
 * TMDEMY — Category Types
 * Strictly reflects api/CATEGORY_API.md
 */

export interface ApiCategoryItem {
  id: string;
  _id?: string;
  name: string;
  slug: string;
  description?: string;
  coursesCount?: number;
  courseCount?: number;
  _count?: {
    courses?: number;
  };
  createdAt?: string;
  updatedAt?: string;
}

export function getCategoryCourseCount(category: ApiCategoryItem): number | null {
  if (typeof category.coursesCount === 'number' && Number.isFinite(category.coursesCount)) {
    return category.coursesCount;
  }
  if (typeof category.courseCount === 'number' && Number.isFinite(category.courseCount)) {
    return category.courseCount;
  }
  if (
    category._count &&
    typeof category._count.courses === 'number' &&
    Number.isFinite(category._count.courses)
  ) {
    return category._count.courses;
  }
  return null;
}

export type Category = ApiCategoryItem;

export interface GetCategoriesParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
}

export interface GetCategoriesResponse {
  success: boolean;
  message?: string;
  data: {
    categories: ApiCategoryItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}
