// pages/plans/plans.js - 添加 preventBubbling 空函数
import { getPlans, createPlan } from '../../utils/api';

Page({
  data: {
    plans: [],
    loading: true,
    addModalVisible: false,
    formData: {
      title: '',
      target_amount: '',
      deadline: ''
    },
    errors: {}
  },

  onLoad() {
    this.checkLoginAndLoad();
  },

  onPullDownRefresh() {
    this.checkLoginAndLoad();
  },

  onShow() {
    this.checkLoginAndLoad();
  },

  checkLoginAndLoad() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    this.loadPlans();
  },

  // 用于阻止事件冒泡的空函数
  preventBubbling() {},

  showDepositModal(e) {
    const id = e.currentTarget.dataset.id;
    this.setData({
      depositModalVisible: true,
      depositId: id,
      depositAmount: '',
      depositError: ''
    });
  },

  hideDepositModal() {
    this.setData({ depositModalVisible: false, depositId: null });
  },

  onDepositInput(e) {
    this.setData({ depositAmount: e.detail.value, depositError: '' });
  },

  async confirmDeposit() {
    if (!this.data.depositAmount || isNaN(this.data.depositAmount) || Number(this.data.depositAmount) <= 0) {
      this.setData({ depositError: '请输入有效的金额' });
      return;
    }
    try {
      wx.showLoading({ title: '存入中...' });
      const api = require('../../utils/api.js');
      await api.depositToPlan(this.data.depositId, Number(this.data.depositAmount));
      wx.hideLoading();
      wx.showToast({ title: '存入成功', icon: 'success' });
      this.hideDepositModal();
      this.loadPlans();
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '存入失败', icon: 'error' });
    }
  },

  showDeletePlanModal(e) {
    const id = e.currentTarget.dataset.id;
    wx.showModal({
      title: '删除计划',
      content: '确定要删除这个攒钱计划吗？',
      success: async (res) => {
        if (res.confirm) {
          try {
            wx.showLoading({ title: '删除中...' });
            const api = require('../../utils/api.js');
            await api.deletePlan(id);
            wx.hideLoading();
            wx.showToast({ title: '已删除', icon: 'success' });
            this.loadPlans();
          } catch(err) {
            wx.hideLoading();
            wx.showToast({ title: '删除失败', icon: 'error' });
          }
        }
      }
    });
  },

  async loadPlans() {
    try {
      wx.showLoading({ title: '加载中...' });
      const data = await getPlans();
      this.setData({
        plans: data.map(p => ({
          ...p,
          current_amount: Number(p.current_amount),
          target_amount: Number(p.target_amount)
        })),
        loading: false
      });
      wx.hideLoading();
      wx.stopPullDownRefresh();
    } catch (err) {
      console.error('加载失败', err);
      wx.hideLoading();
      wx.stopPullDownRefresh();
      wx.showToast({
        title: '加载失败',
        icon: 'error'
      });
    }
  },

  showAddModal() {
    this.setData({
      addModalVisible: true,
      formData: { title: '', target_amount: '', deadline: '' },
      errors: {}
    });
  },

  hideAddModal() {
    this.setData({
      addModalVisible: false
    });
  },

  onTitleInput(e) {
    this.setData({
      'formData.title': e.detail.value,
      'errors.title': ''
    });
  },

  onAmountInput(e) {
    this.setData({
      'formData.target_amount': e.detail.value,
      'errors.target_amount': ''
    });
  },

  onDateChange(e) {
    this.setData({
      'formData.deadline': e.detail.value,
      'errors.deadline': ''
    });
  },

  validate() {
    const errors = {};
    if (!this.data.formData.title.trim()) {
      errors.title = '请输入计划名称';
    }
    if (!this.data.formData.target_amount || isNaN(this.data.formData.target_amount) || Number(this.data.formData.target_amount) <= 0) {
      errors.target_amount = '请输入有效的目标金额';
    }
    if (!this.data.formData.deadline) {
      errors.deadline = '请选择目标日期';
    }
    
    this.setData({ errors });
    return Object.keys(errors).length === 0;
  },

  async onSubmit() {
    if (!this.validate()) {
      return;
    }

    try {
      wx.showLoading({ title: '创建中...' });
      await createPlan({
        title: this.data.formData.title,
        target_amount: parseFloat(this.data.formData.target_amount),
        current_amount: 0.0,
        deadline: this.data.formData.deadline ? `${this.data.formData.deadline}T00:00:00` : null
      });
      wx.hideLoading();
      wx.showToast({
        title: '创建成功！',
        icon: 'success'
      });
      this.hideAddModal();
      this.loadPlans();
    } catch (err) {
      console.error('创建失败', err);
      wx.hideLoading();
      wx.showToast({
        title: '创建失败',
        icon: 'error'
      });
    }
  }
})
