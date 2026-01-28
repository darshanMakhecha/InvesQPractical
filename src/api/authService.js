import apiClient from './apiClient';
import {API_ENDPOINTS} from '../constants/api';
import {storage} from '../utils/storage';

export const authService = {
  async login(email, password) {
    try {
      const response = await apiClient.post(API_ENDPOINTS.LOGIN, {
        email,
        password,
      });
      
      let token = null;
      let user = null;
      
      if (response.data) {
        token = response.data.access_token;
        user = response.data.contact;
      } else {
        token = response.token;
        user = response.user;
      }
      
      if (!token || !user) {
        console.error('Invalid login response - missing token or user:', response);
        return {
          success: false,
          error: 'Invalid response from server',
        };
      }
      
      const mappedUser = {
        id: user.id || user.userid,
        name: user.firstname && user.lastname ? `${user.firstname} ${user.lastname}` : user.name,
        email: user.email,
        phone: user.phonenumber || user.phone,
        role: user.role_id,
        avatar: user.profile_image,
      };

      await storage.saveToken(token);
      await storage.saveUser(mappedUser);
      
      return {
        success: true,
        data: {
          token,
          user: mappedUser,
        },
      };
    } catch (error) {
      console.error('Login Error:', error);
      return {
        success: false,
        error: error.message || 'Login failed',
      };
    }
  },

  async getProfile() {
    try {
      const user = await storage.getUser();
      
      if (user) {
        return {
          success: true,
          data: {
            user: user,
          },
        };
      } else {
        throw new Error('No user data found');
      }
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Failed to fetch profile',
      };
    }
  },

  async logout() {
    try {
      await storage.clearAll();
      return {
        success: true,
      };
    } catch (error) {
      return {
        success: false,
        error: error.message || 'Logout failed',
      };
    }
  },

  async isAuthenticated() {
    const token = await storage.getToken();
    return !!token;
  },

  async getCurrentUser() {
    return await storage.getUser();
  },
};
