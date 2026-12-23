import api from './authService';
import { API_BASE_URL } from './config';

export const paymentService = {
  getPaymentParams: async (campaignId: string, amount: number, donorName: string, donorEmail: string) => {
    try {
      // Use the logged-in axios instance so the JWT token is sent
      const response = await api.post(`${API_BASE_URL}/payments/params`, {
        campaignId,
        amount,
        donorName,
        donorEmail
      });
      return response.data;
    } catch (error) {
      console.error('Error getting payment params:', error);
      throw error;
    }
  },

  getPaymentStatus: async (orderId: string) => {
    try {
      const response = await api.get(`${API_BASE_URL}/payments/status/${orderId}`);
      return response.data;
    } catch (error) {
      console.error('Error getting payment status:', error);
      throw error;
    }
  },
};
