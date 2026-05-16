// utils/api.js - API 封装
const app = getApp();

function request(url, method = 'GET', data = {}) {
  return new Promise((resolve, reject) => {
    // Determine header
    const header = {
      'content-type': 'application/json'
    };
    
    // Auth endpoints might require form-urlencoded
    if (url === '/login') {
      header['content-type'] = 'application/x-www-form-urlencoded';
    } else {
      // Add token for normal requests
      const token = wx.getStorageSync('token');
      if (token) {
        header['Authorization'] = `Bearer ${token}`;
      }
    }

    wx.request({
      url: `${app.globalData.apiUrl}${url}`,
      method: method,
      data: data,
      header: header,
      success(res) {
        if (res.statusCode >= 200 && res.statusCode < 300) {
          resolve(res.data);
        } else if (res.statusCode === 401) {
          if (url === '/login') {
            reject(res);
            return;
          }
          // Token expired or invalid
          wx.removeStorageSync('token');
          wx.showToast({
            title: '登录已过期',
            icon: 'none',
            duration: 2000
          });
          
          // Clear app state and redirect to login
          const pages = getCurrentPages();
          const currPage = pages[pages.length - 1];
          if (currPage && currPage.route !== 'pages/login/login') {
            setTimeout(() => {
               wx.reLaunch({ url: '/pages/login/login' });
            }, 1000);
          }
          reject(res);
        } else {
          reject(res);
        }
      },
      fail(err) {
        reject(err);
      }
    });
  });
}

// Auth API
export function login(username, password) {
  // OAuth2PasswordRequestForm expects form-data / x-www-form-urlencoded
  return request('/login', 'POST', `grant_type=&username=${username}&password=${password}&scope=&client_id=&client_secret=`);
}

export function register(username, password) {
  return request('/register', 'POST', { username, password });
}

// Dashboard API
export function getDashboard() {
  return request('/dashboard');
}

export function getStats() {
  return request('/stats');
}

// Records API
export function getRecords() {
  return request('/records');
}

export function createRecord(data) {
  return request('/records', 'POST', data);
}

export function updateRecord(id, data) {
  return request(`/records/${id}`, 'PUT', data);
}

export function deleteRecord(id) {
  return request(`/records/${id}`, 'DELETE');
}

// Plans API
export function getPlans() {
  return request('/plans');
}

export function createPlan(data) {
  return request('/plans', 'POST', data);
}

export function depositToPlan(id, amount) {
  return request(`/plans/${id}/deposit`, 'PUT', { amount });
}

export function deletePlan(id) {
  return request(`/plans/${id}`, 'DELETE');
}
