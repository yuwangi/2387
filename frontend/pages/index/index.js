// pages/index/index.js - 合并了记录列表功能
import { getDashboard, getRecords, deleteRecord } from '../../utils/api';

Page({
  data: {
    dashboard: null,
    records: [],
    loading: true,
    deleteModalVisible: false,
    deleteId: null
  },

  onLoad() {
    this.checkLoginAndLoad();
  },

  onPullDownRefresh() {
    this.checkLoginAndLoad();
  },

  onShow() {
    // 从添加页面返回时刷新
    this.checkLoginAndLoad();
  },

  checkLoginAndLoad() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    this.loadData();
  },

  handleLogout() {
    wx.showModal({
      title: '提示',
      content: '确定要退出登录吗？',
      success(res) {
        if (res.confirm) {
          wx.removeStorageSync('token');
          wx.reLaunch({ url: '/pages/login/login' });
        }
      }
    });
  },

  async loadData() {
    try {
      wx.showLoading({ title: '加载中...' });
      const [dashRes, recordsRes] = await Promise.all([
        getDashboard(),
        getRecords()
      ]);
      this.setData({
        dashboard: {
          balance: Number(dashRes.balance || 0).toFixed(2),
          total_income: Number(dashRes.total_income || 0).toFixed(2),
          total_expense: Number(dashRes.total_expense || 0).toFixed(2)
        },
        records: recordsRes,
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

  showDeleteModal(e) {
    // 阻止冒泡如果是在 list item 上
    const id = e.currentTarget.dataset.id;
    this.setData({
      deleteModalVisible: true,
      deleteId: id
    });
  },

  hideDeleteModal() {
    this.setData({
      deleteModalVisible: false,
      deleteId: null
    });
  },

  editRecord(e) {
    const item = e.currentTarget.dataset.item;
    this.setData({
      editModalVisible: true,
      editId: item.id,
      editData: {
        type: item.type,
        category: item.category,
        amount: Number(item.amount),
        note: item.note || ''
      }
    });
  },

  hideEditModal() {
    this.setData({
      editModalVisible: false,
      editId: null
    });
  },

  preventBubbling() {},

  switchEditType(e) {
    this.setData({
      'editData.type': e.currentTarget.dataset.type
    });
  },

  onEditCategory(e) {
    this.setData({ 'editData.category': e.detail.value });
  },

  onEditAmount(e) {
    this.setData({ 'editData.amount': e.detail.value });
  },

  onEditNote(e) {
    this.setData({ 'editData.note': e.detail.value });
  },

  async confirmEdit() {
    const { editId, editData } = this.data;
    if (!editData.category.trim() || !editData.amount || isNaN(editData.amount) || Number(editData.amount) <= 0) {
      wx.showToast({ title: '请输入有效的分类和金额', icon: 'none' });
      return;
    }

    try {
      wx.showLoading({ title: '保存中...' });
      const api = require('../../utils/api.js');
      await api.updateRecord(editId, {
        type: editData.type,
        category: editData.category,
        amount: Number(editData.amount),
        note: editData.note
      });
      wx.hideLoading();
      wx.showToast({ title: '修改成功', icon: 'success' });
      this.hideEditModal();
      this.loadData();
    } catch (err) {
      wx.hideLoading();
      wx.showToast({ title: '修改失败', icon: 'error' });
    }
  },

  async confirmDelete() {
    try {
      wx.showLoading({ title: '删除中...' });
      await deleteRecord(this.data.deleteId);
      wx.hideLoading();
      wx.showToast({
        title: '已删除',
        icon: 'success'
      });
      this.hideDeleteModal();
      this.loadData();
    } catch (err) {
      console.error('删除失败', err);
      wx.hideLoading();
      wx.showToast({
        title: '删除失败',
        icon: 'error'
      });
    }
  },

  navigateToAdd() {
    wx.navigateTo({
      url: '/pages/add-record/add-record'
    });
  }
})
