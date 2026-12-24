import { apiClient } from '@/lib/api/client';
import {
  ChangePasswordRequest,
  ChangePasswordResponse,
  GetCurrentUserResponse,
  UpdateProfileRequest,
  UpdateProfileResponse,
  UserProfile,
  UserSocialLinks,
} from '@/types/auth';

export interface PublicTeacherItem {
  id: string;
  _id?: string;
  username: string;
  avatar?: string | null;
  bio?: string | null;
  socialLinks?: UserSocialLinks | null;
  coursesCount?: number;
  _count?: {
    courses?: number;
  };
  createdAt?: string;
}

export interface GetPublicTeachersParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
}

export interface GetPublicTeachersResponse {
  success: boolean;
  message?: string;
  data: {
    teachers: PublicTeacherItem[];
    pagination: {
      page: number;
      limit: number;
      total: number;
      totalPages: number;
    };
  };
}

/**
 * User Service
 * Quản lý tương tác API liên quan đến thông tin người dùng theo api/USER_API.md và api/AUTH_API.md
 */
export const userService = {
  /**
   * Lấy thông tin cá nhân của người dùng hiện tại đang đăng nhập
   * GET /api/users/me
   */
  async getMe(options?: { signal?: AbortSignal }): Promise<UserProfile> {
    const response = await apiClient.get<GetCurrentUserResponse>('/api/users/me', {
      signal: options?.signal,
    });
    return response.data;
  },

  /**
   * Lấy danh sách giảng viên đang hoạt động công khai
   * GET /api/users/teachers
   */
  async getPublicTeachers(
    params?: GetPublicTeachersParams,
    options?: { signal?: AbortSignal }
  ): Promise<GetPublicTeachersResponse> {
    const queryParams: Record<string, string | number | boolean | undefined> = {};

    if (params?.page !== undefined) queryParams.page = params.page;
    if (params?.limit !== undefined) queryParams.limit = params.limit;
    if (params?.search !== undefined && params.search.trim()) {
      queryParams.search = params.search.trim();
    }
    if (params?.sortBy !== undefined) queryParams.sortBy = params.sortBy;

    return apiClient.get<GetPublicTeachersResponse>('/api/users/teachers', {
      params: queryParams,
      skipAuth: true,
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * Lấy thông tin hồ sơ công khai của người dùng theo ID
   * GET /api/users/profile/:id
   */
  async getPublicProfile(id: string, options?: { signal?: AbortSignal }): Promise<UserProfile> {
    const response = await apiClient.get<{ success: boolean; message: string; data: UserProfile }>(
      `/api/users/profile/${id}`,
      {
        signal: options?.signal,
        skipAuth: true,
      }
    );
    return response.data;
  },

  /**
   * Cập nhật thông tin hồ sơ của người dùng hiện tại
   * PUT /api/users/update-me
   */
  async updateMe(data: UpdateProfileRequest, options?: { signal?: AbortSignal }): Promise<UserProfile> {
    const response = await apiClient.put<UpdateProfileResponse>('/api/users/update-me', data, {
      signal: options?.signal,
    });
    return response.data;
  },

  /**
   * Đổi mật khẩu tài khoản cho người dùng đang đăng nhập
   * PUT /api/users/change-password
   */
  async changePassword(
    data: ChangePasswordRequest,
    options?: { signal?: AbortSignal }
  ): Promise<ChangePasswordResponse> {
    return apiClient.put<ChangePasswordResponse>('/api/users/change-password', data, {
      signal: options?.signal,
    });
  },
};
