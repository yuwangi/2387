// app.js
const getApiUrl = () => {
  const env = wx.getAccountInfoSync().miniProgram.envVersion;
  switch (env) {
    case 'develop':
      return 'http://localhost:10387/api'; // 开发版
    case 'trial':
      return 'https://your-trial-api.com/api'; // 体验版
    case 'release':
      return 'https://your-production-api.com/api'; // 正式版
    default:
      return 'http://localhost:10387/api';
  }
};

App({
  globalData: {
    apiUrl: getApiUrl()
  },
  onLaunch() {
    console.log('攒钱小本本启动，当前环境：', wx.getAccountInfoSync().miniProgram.envVersion);
  }
})
