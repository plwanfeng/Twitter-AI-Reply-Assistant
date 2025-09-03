// Twitter AI Reply Assistant - Background Script

class OpenAIAPI {
  constructor() {
    this.apiKey = null;
    this.baseURL = 'https://api.openai.com/v1/chat/completions';
    this.loadApiKey();
  }

  // 从存储中加载API密钥
  async loadApiKey() {
    try {
      const result = await chrome.storage.sync.get(['openaiApiKey']);
      this.apiKey = result.openaiApiKey;
    } catch (error) {
      console.error('加载OpenAI API密钥失败:', error);
    }
  }

  // 保存API密钥
  async saveApiKey(apiKey) {
    try {
      await chrome.storage.sync.set({ openaiApiKey: apiKey });
      this.apiKey = apiKey;
      return true;
    } catch (error) {
      console.error('保存OpenAI API密钥失败:', error);
      return false;
    }
  }

  // 生成AI回复
  async generateReply(tweetContent) {
    if (!this.apiKey) {
      throw new Error('请先设置OpenAI API密钥');
    }

    const prompt = this.createPrompt(tweetContent);
    
    try {
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'gpt-3.5-turbo',
          messages: [
            {
              role: 'system',
              content: '你是一个智能的推特回复助手。请根据用户提供的推文内容，生成一个合适的、有建设性的回复。回复应该：1. 简洁明了，不超过280字符 2. 友善和尊重 3. 相关且有价值 4. 避免争议性话题 5. 使用适当的语气和风格'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 150,
          temperature: 0.7
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`OpenAI API请求失败: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('OpenAI API返回数据格式错误');
      }

      return data.choices[0].message.content.trim();
      
    } catch (error) {
      console.error('OpenAI API调用失败:', error);
      throw error;
    }
  }

  // 创建提示词
  createPrompt(tweetContent) {
    return `请为以下推文生成一个合适的回复：

推文内容："${tweetContent}"

请生成一个简洁、友善且有建设性的回复（不超过280字符）：`;
  }
}

class GeminiAPI {
  constructor() {
    this.apiKey = null;
    this.baseURL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
    this.loadApiKey();
  }

  // 从存储中加载API密钥
  async loadApiKey() {
    try {
      const result = await chrome.storage.sync.get(['geminiApiKey']);
      this.apiKey = result.geminiApiKey;
    } catch (error) {
      console.error('加载Gemini API密钥失败:', error);
    }
  }

  // 保存API密钥
  async saveApiKey(apiKey) {
    try {
      await chrome.storage.sync.set({ geminiApiKey: apiKey });
      this.apiKey = apiKey;
      return true;
    } catch (error) {
      console.error('保存Gemini API密钥失败:', error);
      return false;
    }
  }

  // 生成AI回复
  async generateReply(tweetContent) {
    if (!this.apiKey) {
      throw new Error('请先设置Gemini API密钥');
    }

    const prompt = this.createPrompt(tweetContent);
    
    try {
      const response = await fetch(`${this.baseURL}?key=${this.apiKey}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          contents: [{
            parts: [{
              text: prompt
            }]
          }],
          generationConfig: {
            temperature: 0.7,
            maxOutputTokens: 150
          }
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`Gemini API请求失败: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.candidates || !data.candidates[0] || !data.candidates[0].content || !data.candidates[0].content.parts) {
        throw new Error('Gemini API返回数据格式错误');
      }

      return data.candidates[0].content.parts[0].text.trim();
      
    } catch (error) {
      console.error('Gemini API调用失败:', error);
      throw error;
    }
  }

  // 创建提示词
  createPrompt(tweetContent) {
    return `你是一个智能的推特回复助手。请根据用户提供的推文内容，生成一个合适的、有建设性的回复。回复应该：1. 简洁明了，不超过280字符 2. 友善和尊重 3. 相关且有价值 4. 避免争议性话题 5. 使用适当的语气和风格

请为以下推文生成一个合适的回复：

推文内容："${tweetContent}"

请生成一个简洁、友善且有建设性的回复（不超过280字符）：`;
  }
}

class DeepSeekAPI {
  constructor() {
    this.apiKey = null;
    this.baseURL = 'https://api.deepseek.com/v1/chat/completions';
    this.loadApiKey();
  }

  // 从存储中加载API密钥
  async loadApiKey() {
    try {
      const result = await chrome.storage.sync.get(['deepseekApiKey']);
      this.apiKey = result.deepseekApiKey;
    } catch (error) {
      console.error('加载API密钥失败:', error);
    }
  }

  // 保存API密钥
  async saveApiKey(apiKey) {
    try {
      await chrome.storage.sync.set({ deepseekApiKey: apiKey });
      this.apiKey = apiKey;
      return true;
    } catch (error) {
      console.error('保存API密钥失败:', error);
      return false;
    }
  }

  // 生成AI回复
  async generateReply(tweetContent) {
    if (!this.apiKey) {
      throw new Error('请先设置DeepSeek API密钥');
    }

    const prompt = this.createPrompt(tweetContent);
    
    try {
      const response = await fetch(this.baseURL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.apiKey}`
        },
        body: JSON.stringify({
          model: 'deepseek-chat',
          messages: [
            {
              role: 'system',
              content: '你是一个智能的推特回复助手。请根据用户提供的推文内容，生成一个合适的、有建设性的回复。回复应该：1. 简洁明了，不超过280字符 2. 友善和尊重 3. 相关且有价值 4. 避免争议性话题 5. 使用适当的语气和风格'
            },
            {
              role: 'user',
              content: prompt
            }
          ],
          max_tokens: 150,
          temperature: 0.7,
          stream: false
        })
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(`API请求失败: ${errorData.error?.message || response.statusText}`);
      }

      const data = await response.json();
      
      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error('API返回数据格式错误');
      }

      return data.choices[0].message.content.trim();
      
    } catch (error) {
      console.error('DeepSeek API调用失败:', error);
      throw error;
    }
  }

  // 创建提示词
  createPrompt(tweetContent) {
    return `请为以下推文生成一个合适的回复：

推文内容："${tweetContent}"

请生成一个简洁、友善且有建设性的回复（不超过280字符）：`;
  }
}

// AI服务管理器
class AIServiceManager {
  constructor() {
    this.services = {
      deepseek: new DeepSeekAPI(),
      openai: new OpenAIAPI(),
      gemini: new GeminiAPI()
    };
    this.currentService = 'deepseek'; // 默认服务
    this.loadCurrentService();
  }

  // 加载当前选择的服务
  async loadCurrentService() {
    try {
      const result = await chrome.storage.sync.get(['currentAIService']);
      this.currentService = result.currentAIService || 'deepseek';
    } catch (error) {
      console.error('加载当前AI服务失败:', error);
    }
  }

  // 设置当前服务
  async setCurrentService(serviceName) {
    if (this.services[serviceName]) {
      this.currentService = serviceName;
      await chrome.storage.sync.set({ currentAIService: serviceName });
      return true;
    }
    return false;
  }

  // 获取当前服务实例
  getCurrentService() {
    return this.services[this.currentService];
  }

  // 获取所有可用服务
  getAvailableServices() {
    return Object.keys(this.services);
  }
}

// 初始化AI服务管理器
const aiServiceManager = new AIServiceManager();

// 监听来自content script的消息
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  console.log('收到消息:', request);
  
  switch (request.action) {
    case 'generateReply':
      handleGenerateReply(request, sendResponse);
      return true; // 保持消息通道开放
      
    case 'saveApiKey':
      handleSaveApiKey(request, sendResponse);
      return true;
      
    case 'getApiKey':
      handleGetApiKey(request, sendResponse);
      return true;
      
    case 'setAIService':
      handleSetAIService(request, sendResponse);
      return true;
      
    case 'getCurrentService':
      handleGetCurrentService(sendResponse);
      return true;
      
    case 'getAvailableServices':
      handleGetAvailableServices(sendResponse);
      return true;
      
    default:
      sendResponse({ error: '未知的操作类型' });
      return false;
  }
});

// 处理生成回复请求
async function handleGenerateReply(request, sendResponse) {
  try {
    if (!request.tweetContent) {
      throw new Error('推文内容不能为空');
    }
    
    console.log('开始生成回复，推文内容:', request.tweetContent);
    console.log('使用AI服务:', aiServiceManager.currentService);
    
    const currentService = aiServiceManager.getCurrentService();
    const reply = await currentService.generateReply(request.tweetContent);
    
    console.log('生成的回复:', reply);
    
    sendResponse({ 
      success: true, 
      reply: reply,
      service: aiServiceManager.currentService
    });
    
  } catch (error) {
    console.error('生成回复失败:', error);
    sendResponse({ 
      success: false, 
      error: error.message 
    });
  }
}

// 处理保存API密钥请求
async function handleSaveApiKey(request, sendResponse) {
  try {
    const { serviceName, apiKey } = request;
    let success = false;
    
    if (serviceName && aiServiceManager.services[serviceName]) {
      success = await aiServiceManager.services[serviceName].saveApiKey(apiKey);
    } else {
      // 兼容旧版本，默认保存到当前服务
      const currentService = aiServiceManager.getCurrentService();
      success = await currentService.saveApiKey(apiKey);
    }
    
    sendResponse({ 
      success: success,
      message: success ? 'API密钥保存成功' : 'API密钥保存失败'
    });
  } catch (error) {
    console.error('保存API密钥失败:', error);
    sendResponse({ 
      success: false, 
      error: error.message 
    });
  }
}

// 处理获取API密钥请求
async function handleGetApiKey(request, sendResponse) {
  try {
    const { serviceName } = request;
    let service, apiKey;
    
    if (serviceName && aiServiceManager.services[serviceName]) {
      service = aiServiceManager.services[serviceName];
    } else {
      service = aiServiceManager.getCurrentService();
    }
    
    await service.loadApiKey();
    apiKey = service.apiKey || '';
    
    sendResponse({ 
      success: true, 
      apiKey: apiKey,
      service: serviceName || aiServiceManager.currentService
    });
  } catch (error) {
    console.error('获取API密钥失败:', error);
    sendResponse({ 
      success: false, 
      error: error.message 
    });
  }
}

// 处理设置AI服务请求
async function handleSetAIService(request, sendResponse) {
  try {
    const { serviceName } = request;
    const success = await aiServiceManager.setCurrentService(serviceName);
    
    sendResponse({ 
      success: success,
      currentService: aiServiceManager.currentService,
      message: success ? `已切换到${serviceName}服务` : '切换服务失败'
    });
  } catch (error) {
    console.error('设置AI服务失败:', error);
    sendResponse({ 
      success: false, 
      error: error.message 
    });
  }
}

// 处理获取当前服务请求
async function handleGetCurrentService(sendResponse) {
  try {
    await aiServiceManager.loadCurrentService();
    sendResponse({ 
      success: true, 
      currentService: aiServiceManager.currentService
    });
  } catch (error) {
    console.error('获取当前服务失败:', error);
    sendResponse({ 
      success: false, 
      error: error.message 
    });
  }
}

// 处理获取可用服务列表请求
async function handleGetAvailableServices(sendResponse) {
  try {
    const services = aiServiceManager.getAvailableServices();
    sendResponse({ 
      success: true, 
      services: services
    });
  } catch (error) {
    console.error('获取可用服务失败:', error);
    sendResponse({ 
      success: false, 
      error: error.message 
    });
  }
}

// 插件安装时的初始化
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Twitter AI Reply Assistant 已安装');
  
  if (details.reason === 'install') {
    // 首次安装时打开设置页面
    chrome.tabs.create({
      url: chrome.runtime.getURL('popup.html')
    });
  }
});

// 处理插件图标点击
chrome.action.onClicked.addListener((tab) => {
  // 检查是否在Twitter页面
  if (tab.url && (tab.url.includes('twitter.com') || tab.url.includes('x.com'))) {
    console.log('在Twitter页面，AI助手已激活');
  } else {
    // 不在Twitter页面时打开设置
    chrome.tabs.create({
      url: chrome.runtime.getURL('popup.html')
    });
  }
});

console.log('Twitter AI Reply Assistant Background Script 已加载');
