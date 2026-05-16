// pages/login/login.js
import { login, register } from '../../utils/api';

Page({
  data: {
    isLogin: true,
    username: '',
    password: '',
    loading: false,
    errorMsg: ''
  },

  onLoad() {
    // Clear any existing token on load
    wx.removeStorageSync('token');
  },

  switchTab(e) {
    const isLogin = e.currentTarget.dataset.islogin === 'true';
    this.setData({
      isLogin,
      errorMsg: '',
      password: '' // clear password on switch
    });
  },

  onUsernameInput(e) {
    this.setData({ username: e.detail.value, errorMsg: '' });
  },

  onPasswordInput(e) {
    this.setData({ password: e.detail.value, errorMsg: '' });
  },

  validate() {
    if (!this.data.username.trim()) {
      this.setData({ errorMsg: '请输入用户名' });
      return false;
    }
    if (!this.data.password.trim()) {
      this.setData({ errorMsg: '请输入密码' });
      return false;
    }
    return true;
  },

  async onSubmit() {
    if (!this.validate() || this.data.loading) return;

    this.setData({ loading: true, errorMsg: '' });

    try {
      if (this.data.isLogin) {
        // Login flow
        const res = await login(this.data.username, this.data.password);
        wx.setStorageSync('token', res.access_token);
        
        wx.showToast({ title: '登录成功', icon: 'success' });
        setTimeout(() => {
          wx.switchTab({ url: '/pages/index/index' });
        }, 1000);

      } else {
        // Register flow
        await register(this.data.username, this.data.password);
        wx.showToast({ title: '注册成功', icon: 'success' });
        
        // Auto switch to login
        this.setData({
          isLogin: true,
          password: '',
          loading: false
        });
      }
    } catch (err) {
      console.error('Auth error:', err);
      let errorMsg = '操作失败，请重试';
      
      if (err.data && err.data.detail) {
        errorMsg = err.data.detail;
      } else if (err.errMsg && err.errMsg.includes('request:fail')) {
        errorMsg = '网络请求失败，请检查服务是否运行';
      }
      
      this.setData({ 
        errorMsg,
        loading: false 
      });
    }
  }
})
