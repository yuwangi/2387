// pages/add-record/add-record.js
import { createRecord } from '../../utils/api';

Page({
  data: {
    type: '支出',
    category: '',
    amount: '',
    note: '',
    plans: [],
    selectedPlanIndex: -1,
    errors: {}
  },

  onLoad() {
    this.checkLoginAndLoadPlans();
  },
  
  checkLoginAndLoadPlans() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    this.loadPlans();
  },

  async loadPlans() {
    try {
      const api = require('../../utils/api.js');
      const data = await api.getPlans();
      // 只选取未完成的计划
      this.setData({
        plans: data.filter(p => !p.is_completed)
      });
    } catch (err) {
      console.error('Failed to load plans', err);
    }
  },

  onPlanChange(e) {
    this.setData({
      selectedPlanIndex: e.detail.value
    });
  },

  switchType(e) {
    this.setData({
      type: e.currentTarget.dataset.type,
      selectedPlanIndex: -1 // 切换类型时重置计划选择
    });
  },

  onCategoryInput(e) {
    this.setData({
      category: e.detail.value,
      'errors.category': ''
    });
  },

  onAmountInput(e) {
    this.setData({
      amount: e.detail.value,
      'errors.amount': ''
    });
  },

  onNoteInput(e) {
    this.setData({
      note: e.detail.value
    });
  },

  validate() {
    const errors = {};
    if (!this.data.category.trim()) {
      errors.category = '请输入分类';
    }
    if (!this.data.amount || isNaN(this.data.amount) || Number(this.data.amount) <= 0) {
      errors.amount = '请输入有效的金额';
    }
    
    this.setData({ errors });
    return Object.keys(errors).length === 0;
  },

  async onSubmit() {
    if (!this.validate()) {
      return;
    }

    try {
      wx.showLoading({ title: '保存中...' });
      let plan_id = null;
      if (this.data.selectedPlanIndex >= 0) {
        plan_id = this.data.plans[this.data.selectedPlanIndex].id;
      }

      await createRecord({
        type: this.data.type,
        category: this.data.category,
        amount: Number(this.data.amount),
        note: this.data.note,
        plan_id: plan_id
      });
      wx.hideLoading();
      
      // 使用自定义 Toast 替代原生提示
      wx.showToast({
        title: '记录成功！',
        icon: 'success',
        duration: 2000
      });

      setTimeout(() => {
        wx.navigateBack();
      }, 1500);
    } catch (err) {
      console.error('保存失败', err);
      wx.hideLoading();
      wx.showToast({
        title: '保存失败',
        icon: 'error'
      });
    }
  }
})
