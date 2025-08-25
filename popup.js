// Twitter AI Reply Assistant - Popup Script

class PopupManager {
  constructor() {
    this.init();
  }

  // AI服务切换处理
  async onServiceChange(serviceName) {
    try {
      // 更新UI
      this.updateServiceUI(serviceName);
      
      // 设置当前服务
      await this.sendMessage({ 
        action: 'setAIService', 
        serviceName: serviceName 
      });
      
      // 加载对应服务的API密钥
      const keyResponse = await this.sendMessage({ 
        action: 'getApiKey', 
        serviceName: serviceName 
      });
      
      if (keyResponse.success && keyResponse.apiKey) {
        document.getElementById('apiKey').value = keyResponse.apiKey;
        this.showApiStatus(true, '已连接');
      } else {
        document.getElementById('apiKey').value = '';
        this.hideApiStatus();
      }
      
    } catch (error) {
      console.error('切换AI服务失败:', error);
      this.showStatus('切换服务失败', 'error');
    }
  }

  // 更新服务相关的UI元素
  updateServiceUI(serviceName) {
    const serviceConfig = {
      deepseek: {
        label: 'DeepSeek API 密钥',
        placeholder: '请输入您的 DeepSeek API 密钥',
        helpText: '请在 <a href="https://platform.deepseek.com/api_keys" target="_blank" id="apiKeyLink">DeepSeek 平台</a> 获取您的 API 密钥'
      },
      openai: {
        label: 'OpenAI API 密钥',
        placeholder: '请输入您的 OpenAI API 密钥',
        helpText: '请在 <a href="https://platform.openai.com/api-keys" target="_blank" id="apiKeyLink">OpenAI 平台</a> 获取您的 API 密钥'
      },
      gemini: {
        label: 'Gemini API 密钥',
        placeholder: '请输入您的 Gemini API 密钥',
        helpText: '请在 <a href="https://makersuite.google.com/app/apikey" target="_blank" id="apiKeyLink">Google AI Studio</a> 获取您的 API 密钥'
      }
    };
    
    const config = serviceConfig[serviceName] || serviceConfig.deepseek;
    
    document.getElementById('apiKeyLabel').textContent = config.label;
    document.getElementById('apiKey').placeholder = config.placeholder;
    document.getElementById('apiKeyHelp').innerHTML = config.helpText;
  }

  init() {
    this.bindEvents();
    this.loadSettings();
  }

  bindEvents() {
    // AI服务选择变化
    document.getElementById('aiService').addEventListener('change', (e) => {
      this.onServiceChange(e.target.value);
    });

    // 保存设置
    document.getElementById('settingsForm').addEventListener('submit', (e) => {
      e.preventDefault();
      this.saveSettings();
    });

    // 测试连接
    document.getElementById('testBtn').addEventListener('click', () => {
      this.testConnection();
    });

    // API密钥输入变化
    document.getElementById('apiKey').addEventListener('input', () => {
      this.hideApiStatus();
    });

    // 帮助链接
    document.getElementById('helpLink').addEventListener('click', (e) => {
      e.preventDefault();
      this.showHelp();
    });
  }

  // 加载已保存的设置
  async loadSettings() {
    try {
      // 获取当前AI服务
      const serviceResponse = await this.sendMessage({ action: 'getCurrentService' });
      const currentService = serviceResponse.success ? (serviceResponse.serviceName || serviceResponse.currentService || 'deepseek') : 'deepseek';
      
      // 设置服务选择器
      document.getElementById('aiService').value = currentService;
      
      // 更新UI标签
      this.updateServiceUI(currentService);
      
      // 加载对应服务的API密钥
      const keyResponse = await this.sendMessage({ 
        action: 'getApiKey', 
        serviceName: currentService 
      });
      
      if (keyResponse.success && keyResponse.apiKey) {
        document.getElementById('apiKey').value = keyResponse.apiKey;
        this.showApiStatus(true, '已连接');
      }
      
      // 加载自定义提示词
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const result = await chrome.storage.sync.get(['customPrompt']);
        if (result.customPrompt) {
          document.getElementById('customPrompt').value = result.customPrompt;
        }
      } else {
        // 模拟环境，使用localStorage
        const customPrompt = localStorage.getItem('customPrompt');
        if (customPrompt) {
          document.getElementById('customPrompt').value = customPrompt;
        }
      }
      
    } catch (error) {
      console.error('加载设置失败:', error);
      this.showStatus('加载设置失败', 'error');
    }
  }

  // 保存设置
  async saveSettings() {
    const saveBtn = document.getElementById('saveBtn');
    const originalText = saveBtn.textContent;
    
    try {
      saveBtn.disabled = true;
      saveBtn.textContent = '保存中...';
      
      const apiKey = document.getElementById('apiKey').value.trim();
      const customPrompt = document.getElementById('customPrompt').value.trim();
      const currentService = document.getElementById('aiService').value;
      
      if (!apiKey) {
        const serviceNames = {
          deepseek: 'DeepSeek',
          openai: 'OpenAI',
          gemini: 'Gemini'
        };
        throw new Error(`请输入 ${serviceNames[currentService]} API 密钥`);
      }
      
      // 保存自定义提示词
      if (typeof chrome !== 'undefined' && chrome.storage) {
        await chrome.storage.sync.set({
          customPrompt: customPrompt
        });
      } else {
        // 模拟环境，使用localStorage
        localStorage.setItem('customPrompt', customPrompt);
      }
      
      // 通知后台脚本更新API密钥
      const response = await this.sendMessage({
        action: 'saveApiKey',
        serviceName: currentService,
        apiKey: apiKey
      });
      
      if (response.success) {
        this.showStatus('设置保存成功！', 'success');
        this.showApiStatus(true, '已连接');
      } else {
        throw new Error(response.error || '保存失败');
      }
      
    } catch (error) {
      console.error('保存设置失败:', error);
      this.showStatus(error.message, 'error');
      this.showApiStatus(false, '连接失败');
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = originalText;
    }
  }

  // 测试API连接
  async testConnection() {
    const testBtn = document.getElementById('testBtn');
    const originalText = testBtn.textContent;
    
    try {
      testBtn.disabled = true;
      testBtn.textContent = '测试中...';
      
      const apiKey = document.getElementById('apiKey').value.trim();
      
      if (!apiKey) {
        throw new Error('请先输入 API 密钥');
      }
      
      // 发送测试请求
      const response = await this.sendMessage({
        action: 'generateReply',
        tweetContent: '这是一条测试推文，用于验证API连接是否正常。'
      });
      
      if (response.success) {
        this.showStatus('API 连接测试成功！', 'success');
        this.showApiStatus(true, '连接正常');
      } else {
        throw new Error(response.error || '连接测试失败');
      }
      
    } catch (error) {
      console.error('测试连接失败:', error);
      this.showStatus(`连接测试失败: ${error.message}`, 'error');
      this.showApiStatus(false, '连接失败');
    } finally {
      testBtn.disabled = false;
      testBtn.textContent = originalText;
    }
  }

  // 显示状态消息
  showStatus(message, type = 'success') {
    const statusEl = document.getElementById('status');
    statusEl.textContent = message;
    statusEl.className = `status ${type}`;
    statusEl.style.display = 'block';
    
    // 3秒后自动隐藏
    setTimeout(() => {
      statusEl.style.display = 'none';
    }, 3000);
  }

  // 显示API状态
  showApiStatus(connected, text) {
    const statusEl = document.getElementById('apiStatus');
    const textEl = document.getElementById('apiStatusText');
    
    statusEl.className = `api-status ${connected ? 'connected' : 'disconnected'}`;
    textEl.textContent = text;
    statusEl.style.display = 'flex';
  }

  // 隐藏API状态
  hideApiStatus() {
    const statusEl = document.getElementById('apiStatus');
    statusEl.style.display = 'none';
  }

  // 发送消息给后台脚本
  async sendMessage(message) {
    // 检查是否在扩展环境中
    if (typeof chrome === 'undefined' || !chrome.runtime) {
      console.log('模拟扩展环境 - 消息:', message);
      // 模拟响应用于预览
      if (message.action === 'getCurrentService') {
        return { success: true, currentService: 'deepseek' };
      }
      if (message.action === 'getApiKey') {
        return { success: false, apiKey: '' };
      }
      return { success: true };
    }
    
    return new Promise((resolve) => {
      chrome.runtime.sendMessage(message, (response) => {
        if (chrome.runtime.lastError) {
          console.error('发送消息失败:', chrome.runtime.lastError);
          resolve({ success: false, error: chrome.runtime.lastError.message });
        } else {
          resolve(response || { success: false, error: '无响应' });
        }
      });
    });
  }

  // 显示帮助信息
  showHelp() {
    const helpContent = `
使用说明：

1. 选择AI服务：
   - DeepSeek: 高性价比的中文AI服务
   - OpenAI: GPT系列模型，功能强大
   - Gemini: Google的AI服务

2. 获取API密钥：
   DeepSeek: https://platform.deepseek.com/api_keys
   OpenAI: https://platform.openai.com/api-keys
   Gemini: https://makersuite.google.com/app/apikey

3. 使用插件：
   - 在 Twitter/X 页面打开任意推文
   - 在回复框附近找到 "AI助手" 按钮
   - 点击按钮自动生成智能回复

4. 自定义提示词：
   - 可以指定回复的风格和语气
   - 例如："请用幽默风趣的语气回复"
   - 例如："请用专业严肃的语气回复"

5. 注意事项：
   - 请确保网络连接正常
   - API 密钥请妥善保管
   - 生成的回复仅供参考
   - 不同AI服务的API密钥分别保存
    `;
    
    alert(helpContent);
  }
}

// 初始化弹出窗口管理器
const popupManager = new PopupManager();

// 页面加载完成后的额外初始化
document.addEventListener('DOMContentLoaded', () => {
  console.log('Twitter AI Assistant Popup 已加载');
  
  // 检查是否在Twitter页面（仅在扩展环境中）
  if (typeof chrome !== 'undefined' && chrome.tabs) {
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const currentTab = tabs[0];
      if (currentTab && (currentTab.url.includes('twitter.com') || currentTab.url.includes('x.com'))) {
        // 在Twitter页面，显示额外提示
        const header = document.querySelector('.header p');
        if (header) {
          header.textContent = '当前在 Twitter 页面，插件已激活';
          header.style.color = '#00ba7c';
        }
      }
    });
  }
});