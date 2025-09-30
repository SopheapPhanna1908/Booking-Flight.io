// API Helper Functions for MongoDB Backend
const API_BASE_URL = 'http://localhost:3000/api';

// API Helper Class
class BookingAPI {
  
  // Fetch all bookings
  static async getAllBookings() {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const bookings = await response.json();
      return bookings;
    } catch (error) {
      console.error('Error fetching bookings:', error);
      throw error;
    }
  }

  // Create new booking
  static async createBooking(bookingData) {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      const newBooking = await response.json();
      return newBooking;
    } catch (error) {
      console.error('Error creating booking:', error);
      throw error;
    }
  }

  // Update existing booking
  static async updateBooking(bookingId, bookingData) {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(bookingData)
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      const updatedBooking = await response.json();
      return updatedBooking;
    } catch (error) {
      console.error('Error updating booking:', error);
      throw error;
    }
  }

  // Delete booking
  static async deleteBooking(bookingId) {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings/${bookingId}`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error deleting booking:', error);
      throw error;
    }
  }

  // Search bookings
  static async searchBookings(searchTerm) {
    try {
      if (!searchTerm || searchTerm.trim() === '') {
        return await this.getAllBookings();
      }
      
      const response = await fetch(`${API_BASE_URL}/bookings/search/${encodeURIComponent(searchTerm)}`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const bookings = await response.json();
      return bookings;
    } catch (error) {
      console.error('Error searching bookings:', error);
      throw error;
    }
  }

  // Clear all bookings (for development)
  static async clearAllBookings() {
    try {
      const response = await fetch(`${API_BASE_URL}/bookings`, {
        method: 'DELETE'
      });
      
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || `HTTP error! status: ${response.status}`);
      }
      
      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error clearing bookings:', error);
      throw error;
    }
  }

  // Check if API is available
  static async checkHealth() {
    try {
      const response = await fetch(`${API_BASE_URL}/health`);
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const health = await response.json();
      return health;
    } catch (error) {
      console.error('API health check failed:', error);
      return null;
    }
  }
}

// Legacy compatibility functions (to replace localStorage usage)
const BookingStorage = {
  async getBookings() {
    try {
      return await BookingAPI.getAllBookings();
    } catch (error) {
      console.error('Failed to get bookings from API, falling back to localStorage');
      const localBookings = localStorage.getItem('bookings');
      return localBookings ? JSON.parse(localBookings) : [];
    }
  },

  async saveBooking(bookingData) {
    try {
      return await BookingAPI.createBooking(bookingData);
    } catch (error) {
      console.error('Failed to save booking to API, falling back to localStorage');
      const bookings = JSON.parse(localStorage.getItem('bookings') || '[]');
      bookings.push(bookingData);
      localStorage.setItem('bookings', JSON.stringify(bookings));
      return bookingData;
    }
  },

  async updateBooking(index, bookingData) {
    try {
      // For API, we need the booking ID instead of array index
      const bookingId = bookingData._id || bookingData.id;
      if (bookingId) {
        return await BookingAPI.updateBooking(bookingId, bookingData);
      } else {
        throw new Error('No booking ID found');
      }
    } catch (error) {
      console.error('Failed to update booking via API, falling back to localStorage');
      const bookings = JSON.parse(localStorage.getItem('bookings') || '[]');
      bookings[index] = bookingData;
      localStorage.setItem('bookings', JSON.stringify(bookings));
      return bookingData;
    }
  },

  async deleteBooking(bookingId) {
    try {
      return await BookingAPI.deleteBooking(bookingId);
    } catch (error) {
      console.error('Failed to delete booking via API');
      throw error;
    }
  },

  async clearAllBookings() {
    try {
      await BookingAPI.clearAllBookings();
      localStorage.removeItem('bookings');
      return true;
    } catch (error) {
      console.error('Failed to clear bookings via API, clearing localStorage only');
      localStorage.removeItem('bookings');
      return true;
    }
  }
};

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { BookingAPI, BookingStorage };
}
