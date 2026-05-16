// pages/stats/stats.js
import { getStats } from '../../utils/api';

// 预设颜色盘
const COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#f97316'];

Page({
  data: {
    stats: null,
    loading: true
  },

  onLoad() {
    this.checkLoginAndLoad();
  },

  onShow() {
    this.checkLoginAndLoad();
  },

  onPullDownRefresh() {
    this.checkLoginAndLoad();
  },

  checkLoginAndLoad() {
    const token = wx.getStorageSync('token');
    if (!token) {
      wx.reLaunch({ url: '/pages/login/login' });
      return;
    }
    this.loadStats();
  },

  async loadStats() {
    try {
      wx.showLoading({ title: '加载中...' });
      const stats = await getStats();
      
      // 处理按分类数据（计算百分比和颜色）
      if (stats.by_category && stats.by_category.length > 0) {
        const totalAmount = stats.by_category.reduce((sum, item) => sum + Number(item.amount), 0);
        stats.by_category.forEach((item, index) => {
          item.amount = Number(item.amount);
          item.percent = ((item.amount / totalAmount) * 100).toFixed(1);
          item.color = COLORS[index % COLORS.length];
        });
      }

      this.setData({
        stats,
        loading: false
      });
      wx.hideLoading();
      wx.stopPullDownRefresh();

      // 绘制图表
      setTimeout(() => {
        this.drawBarChart(stats.monthly);
        if (stats.by_category && stats.by_category.length > 0) {
          this.drawPieChart(stats.by_category);
        }
      }, 100); // 确保节点已渲染
    } catch (err) {
      console.error('加载统计失败', err);
      wx.hideLoading();
      wx.stopPullDownRefresh();
    }
  },

  drawBarChart(monthlyData) {
    if (!monthlyData || monthlyData.length === 0) return;
    
    const query = wx.createSelectorQuery();
    query.select('#barChart')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;
        
        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);

        const width = res[0].width;
        const height = res[0].height;
        const padding = { top: 20, right: 10, bottom: 30, left: 40 };
        
        // 找到最大值
        let maxVal = 0;
        monthlyData.forEach(d => {
          d.income = Number(d.income);
          d.expense = Number(d.expense);
          if (d.income > maxVal) maxVal = d.income;
          if (d.expense > maxVal) maxVal = d.expense;
        });
        // 留出10%裕量
        maxVal = maxVal === 0 ? 100 : maxVal * 1.1;

        // 清空
        ctx.clearRect(0, 0, width, height);
        
        // 画刻度线和背景参考
        const drawAreaHeight = height - padding.top - padding.bottom;
        const drawAreaWidth = width - padding.left - padding.right;
        
        ctx.strokeStyle = '#e2e8f0';
        ctx.lineWidth = 1;
        ctx.beginPath();
        // 画两条参考线
        for (let i = 0; i <= 4; i++) {
          const y = padding.top + drawAreaHeight - (drawAreaHeight * (i/4));
          ctx.moveTo(padding.left, y);
          ctx.lineTo(width - padding.right, y);
          
          // 画y轴刻度文字
          ctx.font = '10px sans-serif';
          ctx.fillStyle = '#94a3b8';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'middle';
          const val = Math.round(maxVal * (i/4));
          // 简写，如 12k
          const valStr = val >= 1000 ? (val/1000).toFixed(1) + 'k' : val;
          ctx.fillText(valStr.toString(), padding.left - 5, y);
        }
        ctx.stroke();

        // 柱状图参数
        const barWidth = drawAreaWidth / (monthlyData.length * 2.5); // 稍微细一点，每类留出空隙
        const groupSpacing = drawAreaWidth / monthlyData.length;

        // 画柱子
        monthlyData.forEach((d, i) => {
          const centerX = padding.left + groupSpacing * i + groupSpacing * 0.5;
          
          // 收入柱 (绿)
          const hInc = (d.income / maxVal) * drawAreaHeight;
          const yInc = padding.top + drawAreaHeight - hInc;
          ctx.fillStyle = '#059669';
          ctx.beginPath();
          ctx.roundRect(centerX - barWidth, yInc, barWidth * 0.8, hInc, [3, 3, 0, 0]);
          ctx.fill();

          // 支出柱 (红)
          const hExp = (d.expense / maxVal) * drawAreaHeight;
          const yExp = padding.top + drawAreaHeight - hExp;
          ctx.fillStyle = '#dc2626';
          ctx.beginPath();
          ctx.roundRect(centerX, yExp, barWidth * 0.8, hExp, [3, 3, 0, 0]);
          ctx.fill();
          
          // 画x轴月份
          ctx.font = '10px sans-serif';
          ctx.fillStyle = '#64748b';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'top';
          // 取月 "02" 从 "2026-02"
          const mStr = d.month.split('-')[1];
          ctx.fillText(mStr + '月', centerX, padding.top + drawAreaHeight + 8);
        });

      });
  },

  drawPieChart(categoryData) {
    if (!categoryData || categoryData.length === 0) return;

    const query = wx.createSelectorQuery();
    query.select('#pieChart')
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res[0]) return;
        const canvas = res[0].node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getSystemInfoSync().pixelRatio;
        
        canvas.width = res[0].width * dpr;
        canvas.height = res[0].height * dpr;
        ctx.scale(dpr, dpr);

        const width = res[0].width;
        const height = res[0].height;
        const centerX = width / 2;
        const centerY = height / 2;
        const radius = Math.min(centerX, centerY) - 10;
        
        ctx.clearRect(0, 0, width, height);

        const total = categoryData.reduce((sum, d) => sum + Number(d.amount), 0);
        let currentAngle = -0.5 * Math.PI; // 从12点开始

        categoryData.forEach((d) => {
          const angle = (d.amount / total) * 2 * Math.PI;
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.arc(centerX, centerY, radius, currentAngle, currentAngle + angle);
          ctx.fillStyle = d.color;
          ctx.fill();
          currentAngle += angle;
        });
        
        // 如果要画环形，这里可以覆盖一个内圆
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * 0.6, 0, 2 * Math.PI);
        ctx.fillStyle = '#ffffff';
        ctx.fill();

        // 内部写总计
        ctx.font = 'bold 16px sans-serif';
        ctx.fillStyle = '#1e293b';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';
        ctx.fillText('总计', centerX, centerY - 2);
        
        ctx.font = 'bold 18px sans-serif';
        ctx.fillStyle = '#dc2626';
        ctx.textBaseline = 'top';
        ctx.fillText('¥' + total.toFixed(0), centerX, centerY + 2);

      });
  }
})
