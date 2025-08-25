// Twitter AI Reply Assistant - Content Script

class TwitterAIAssistant {
  constructor() {
    this.isProcessing = false;
    this.init();
  }

  init() {
    console.log('Twitter AI Assistant 插件已加载');
    
    // 添加调试信息
    const debugInfo = document.createElement('div');
    debugInfo.style.cssText = `
      position: fixed;
      top: 10px;
      right: 10px;
      background: #1d9bf0;
      color: white;
      padding: 8px 12px;
      border-radius: 6px;
      font-size: 12px;
      z-index: 10000;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto;
    `;
    debugInfo.textContent = 'AI助手已加载';
    document.body.appendChild(debugInfo);
    
    // 3秒后移除调试信息
    setTimeout(() => {
      if (debugInfo.parentNode) {
        debugInfo.parentNode.removeChild(debugInfo);
      }
    }, 3000);
    
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', () => this.start());
    } else {
      this.start();
    }
  }

  start() {
    console.log('开始启动 Twitter AI Assistant');
    console.log('当前页面URL:', window.location.href);
    console.log('页面标题:', document.title);
    
    // 延迟执行，确保页面完全加载
    setTimeout(() => {
      console.log('开始添加AI按钮');
      this.addAIButtons();
      this.observePageChanges();
      
      // 每5秒检查一次是否需要添加按钮
      setInterval(() => {
        console.log('定期检查并添加AI按钮');
        this.addAIButtons();
      }, 5000);
    }, 2000);
  }

  // 监听页面变化（Twitter是SPA应用）
  observePageChanges() {
    const observer = new MutationObserver((mutations) => {
      let shouldUpdate = false;
      mutations.forEach((mutation) => {
        if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
          shouldUpdate = true;
        }
      });
      if (shouldUpdate) {
        setTimeout(() => this.addAIButtons(), 1000);
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  // 添加AI助手按钮到回复框
  addAIButtons() {
    // 简化的选择器，专注于最常见的情况
    const selectors = [
      '[contenteditable="true"]',
      '[role="textbox"]',
      '.public-DraftEditor-content',
      '.notranslate'
    ];
    
    let replyBoxes = [];
    selectors.forEach(selector => {
      const elements = document.querySelectorAll(selector);
      elements.forEach(el => {
        // 检查是否是回复框（包含特定属性或在特定容器中）
        if (el.getAttribute('aria-label') || 
            el.closest('[data-testid*="tweet"]') ||
            el.closest('[data-testid*="reply"]') ||
            el.closest('form')) {
          replyBoxes.push(el);
        }
      });
    });
    
    // 去重
    replyBoxes = [...new Set(replyBoxes)];
    
    console.log('找到回复框数量:', replyBoxes.length);
    
    replyBoxes.forEach((replyBox, index) => {
      console.log(`处理回复框 ${index}:`, replyBox);
      console.log('回复框属性:', {
        tagName: replyBox.tagName,
        className: replyBox.className,
        ariaLabel: replyBox.getAttribute('aria-label'),
        dataTestId: replyBox.getAttribute('data-testid')
      });
      
      // 检查是否已经添加过按钮
      if (replyBox.hasAttribute('data-ai-button-added')) {
        console.log('已添加过按钮，跳过');
        return;
      }
      
      // 查找或创建工具栏
      const toolBar = this.findOrCreateToolBar(replyBox);
      console.log('找到/创建工具栏:', toolBar);
      
      if (toolBar && !toolBar.querySelector('.ai-reply-button')) {
        console.log('添加AI按钮');
        this.addAIButton(toolBar, replyBox);
        replyBox.setAttribute('data-ai-button-added', 'true');
      } else {
        console.log('未找到合适的工具栏或按钮已存在');
      }
    });
  }

  // 查找或创建工具栏
  findOrCreateToolBar(replyBox) {
    console.log('开始查找工具栏，回复框:', replyBox);
    
    // 首先查找是否已经有AI创建的工具栏
    const existingAIToolBar = replyBox.parentElement?.querySelector('[data-ai-created="true"]');
    if (existingAIToolBar) {
      console.log('找到已存在的AI工具栏:', existingAIToolBar);
      return existingAIToolBar;
    }
    
    // 查找回复框的容器
    const targetContainer = replyBox.closest('form') || 
                           replyBox.closest('div[role="group"]') ||
                           replyBox.closest('div') ||
                           replyBox.parentElement;
    
    if (targetContainer) {
      // 创建新的工具栏，专门放在回复框下方
      const newToolBar = document.createElement('div');
      newToolBar.setAttribute('data-testid', 'ai-toolBar');
      newToolBar.setAttribute('data-ai-created', 'true');
      newToolBar.style.cssText = `
        display: flex;
        align-items: center;
        justify-content: flex-start;
        margin-top: -17px;
        padding: -10px 0;
        gap: 8px;
        position: relative;
        z-index: 1000;
      `;
      
      // 找到回复框在容器中的位置，将工具栏插入到回复框后面
      const replyBoxContainer = replyBox.closest('div');
      if (replyBoxContainer && replyBoxContainer.parentElement) {
        // 在回复框容器后面插入工具栏
        replyBoxContainer.parentElement.insertBefore(newToolBar, replyBoxContainer.nextSibling);
        console.log('在回复框后插入新工具栏:', newToolBar);
      } else {
        // 备用方案：添加到容器末尾
        targetContainer.appendChild(newToolBar);
        console.log('添加工具栏到容器末尾:', newToolBar);
      }
      
      return newToolBar;
    }
    
    console.log('无法创建工具栏');
    return null;
  }

  // 创建AI助手按钮
  addAIButton(toolBar, replyBox) {
    console.log('开始创建AI按钮');
    
    const aiButton = document.createElement('button');
    aiButton.className = 'ai-reply-button';
    aiButton.setAttribute('data-tooltip', '使用AI生成回复');
    aiButton.style.cssText = `
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 6px 12px;
      margin: 0;
      background: linear-gradient(45deg, #ff6b6b, #4ecdc4, #45b7d1, #96ceb4, #ffeaa7, #dda0dd, #ff6b6b);
      background-size: 400% 400%;
      animation: gradientFlow 3s ease infinite;
      color: white;
      border: 2px solid transparent;
      border-radius: 20px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
      box-shadow: 0 4px 15px rgba(255, 107, 107, 0.4), 0 0 20px rgba(78, 205, 196, 0.3), inset 0 1px 0 rgba(255,255,255,0.2);
      position: relative;
      overflow: hidden;
      height: 32px;
      min-width: auto;
      z-index: 1000;
      transform: translateY(0);
    `;
    
    // 创建流光边框效果
    const borderGlow = document.createElement('div');
    borderGlow.style.cssText = `
      position: absolute;
      top: -2px;
      left: -2px;
      right: -2px;
      bottom: -2px;
      background: linear-gradient(45deg, #ff6b6b, #4ecdc4, #45b7d1, #96ceb4, #ffeaa7, #dda0dd, #ff6b6b);
      background-size: 400% 400%;
      border-radius: 22px;
      z-index: -1;
      animation: gradientFlow 2s ease infinite;
      filter: blur(1px);
    `;
    aiButton.appendChild(borderGlow);
    
    // 添加悬停效果
     aiButton.addEventListener('mouseenter', () => {
       aiButton.style.transform = 'translateY(-3px) scale(1.08)';
       aiButton.style.animationDuration = '1.5s';
       borderGlow.style.animationDuration = '1s';
       borderGlow.style.filter = 'blur(2px)';
     });
     
     aiButton.addEventListener('mouseleave', () => {
       aiButton.style.transform = 'translateY(0) scale(1)';
       aiButton.style.animationDuration = '3s';
       borderGlow.style.animationDuration = '2s';
       borderGlow.style.filter = 'blur(1px)';
     });
    
    // 添加点击动画
    aiButton.addEventListener('mousedown', () => {
      aiButton.style.transform = 'translateY(0) scale(0.95)';
    });
    
    aiButton.addEventListener('mouseup', () => {
      aiButton.style.transform = 'translateY(-2px) scale(1.05)';
    });
    
    aiButton.innerHTML = `
      <div class="ai-icon-container" style="position: relative; display: flex; align-items: center;">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style="filter: drop-shadow(0 0 4px rgba(255,255,255,0.5));">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/>
        </svg>
        <div class="pulse-ring" style="
          position: absolute;
          top: 50%;
          left: 50%;
          transform: translate(-50%, -50%);
          width: 20px;
          height: 20px;
          border: 2px solid rgba(255,255,255,0.3);
          border-radius: 50%;
          animation: pulse 2s infinite;
          pointer-events: none;
        "></div>
      </div>
      <span class="ai-button-text" style="text-shadow: 0 0 8px rgba(255,255,255,0.3);">AI助手</span>
    `;
    
    // 添加CSS动画
     if (!document.getElementById('ai-button-styles')) {
       const style = document.createElement('style');
       style.id = 'ai-button-styles';
       style.textContent = `
         @keyframes gradientFlow {
           0% {
             background-position: 0% 50%;
           }
           50% {
             background-position: 100% 50%;
           }
           100% {
             background-position: 0% 50%;
           }
         }
         
         @keyframes pulse {
           0% {
             transform: translate(-50%, -50%) scale(0.8);
             opacity: 1;
           }
           100% {
             transform: translate(-50%, -50%) scale(1.4);
             opacity: 0;
           }
         }
         
         @keyframes sparkle {
           0%, 100% { opacity: 0; transform: scale(0) rotate(0deg); }
           50% { opacity: 1; transform: scale(1) rotate(180deg); }
         }
         
         @keyframes streamingLight {
           0% {
             transform: translateX(-100%) skewX(-15deg);
             opacity: 0;
           }
           50% {
             opacity: 1;
           }
           100% {
             transform: translateX(200%) skewX(-15deg);
             opacity: 0;
           }
         }
         
         .ai-reply-button::before {
           content: '';
           position: absolute;
           top: 0;
           left: -100%;
           width: 100%;
           height: 100%;
           background: linear-gradient(90deg, transparent, rgba(255,255,255,0.4), transparent);
           border-radius: 20px;
           animation: streamingLight 2s infinite;
           pointer-events: none;
         }
         
         .ai-reply-button::after {
           content: '';
           position: absolute;
           top: 50%;
           left: 50%;
           width: 4px;
           height: 4px;
           background: rgba(255,255,255,0.8);
           border-radius: 50%;
           transform: translate(-50%, -50%);
           animation: sparkle 1.5s infinite;
           pointer-events: none;
         }
         
         @keyframes shimmer {
           0% { transform: translateX(-100%); }
           100% { transform: translateX(100%); }
         }
         
         @keyframes glow {
           0%, 100% {
             box-shadow: 0 4px 15px rgba(255, 107, 107, 0.4), 0 0 20px rgba(78, 205, 196, 0.3);
           }
           50% {
             box-shadow: 0 6px 25px rgba(255, 107, 107, 0.6), 0 0 30px rgba(78, 205, 196, 0.5), 0 0 40px rgba(69, 183, 209, 0.3);
           }
         }
         
         .ai-reply-button:hover {
           animation: glow 1s infinite;
         }
       `;
       document.head.appendChild(style);
     }
    
    aiButton.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      console.log('AI按钮被点击');
      this.handleAIReply(replyBox, aiButton);
    });

    // 直接将按钮添加到工具栏
    toolBar.appendChild(aiButton);
    console.log('AI按钮已添加到工具栏');
  }

  // 处理AI回复
  async handleAIReply(originalReplyBox, button) {
    if (this.isProcessing) return;
    
    this.isProcessing = true;
    const originalText = button.querySelector('.ai-button-text').textContent;
    
    try {
      // 1. 重新查找当前活跃的回复框
      this.updateButtonStatus(button, '正在定位回复框...');
      const currentReplyBox = this.findActiveReplyBox(button);
      
      if (!currentReplyBox) {
        throw new Error('无法找到活跃的回复框');
      }
      
      console.log('找到活跃回复框:', currentReplyBox);
      
      // 2. 读取推文内容
      this.updateButtonStatus(button, '正在读取推文...');
      const tweetContent = this.extractTweetContent(currentReplyBox);
      
      if (!tweetContent) {
        throw new Error('无法读取推文内容');
      }

      // 3. 发送给AI总结
      this.updateButtonStatus(button, '总结中...');
      
      // 4. 生成回复
      this.updateButtonStatus(button, '思考回复中...');
      
      const reply = await this.generateAIReply(tweetContent);
      
      // 5. 复制到回复框
      this.updateButtonStatus(button, '复制回复中...');
      this.insertReplyToTextbox(currentReplyBox, reply);
      
      this.updateButtonStatus(button, '完成！');
      setTimeout(() => {
        this.updateButtonStatus(button, originalText);
      }, 2000);
      
    } catch (error) {
      console.error('AI回复生成失败:', error);
      this.updateButtonStatus(button, '失败，请重试');
      setTimeout(() => {
        this.updateButtonStatus(button, originalText);
      }, 3000);
    } finally {
      this.isProcessing = false;
    }
  }
  
  // 查找当前活跃的回复框
  findActiveReplyBox(button) {
    console.log('开始查找活跃回复框');
    
    // 方法1: 从按钮向上查找最近的回复框
    let container = button.closest('[data-testid*="tweet"]') || 
                   button.closest('[data-testid*="reply"]') || 
                   button.closest('form') ||
                   button.closest('[role="main"]');
    
    if (container) {
      const replyBox = this.findValidReplyBox(container);
      if (replyBox) {
        console.log('方法1找到回复框:', replyBox);
        return replyBox;
      }
    }
    
    // 方法2: 查找当前聚焦的元素
    const focusedElement = document.activeElement;
    if (this.isValidReplyBox(focusedElement)) {
      console.log('方法2找到聚焦的回复框:', focusedElement);
      return focusedElement;
    }
    
    // 方法3: 查找页面上所有有效的回复框
    const validReplyBox = this.findValidReplyBox(document);
    if (validReplyBox) {
      console.log('方法3找到有效回复框:', validReplyBox);
      return validReplyBox;
    }
    
    console.log('未找到活跃回复框');
    return null;
  }
  
  // 查找有效的回复框
  findValidReplyBox(container) {
    // Twitter的回复框通常有这些特征
    const selectors = [
      // 新版Twitter的回复框
      '[data-testid="tweetTextarea_0"]',
      '[data-testid="tweetTextarea_1"]', 
      '[data-testid="tweetTextarea_2"]',
      // 通用的可编辑元素
      '[contenteditable="true"][role="textbox"]',
      '[contenteditable="true"][aria-label*="推文"]',
      '[contenteditable="true"][aria-label*="Tweet"]',
      '[contenteditable="true"][aria-label*="回复"]',
      '[contenteditable="true"][aria-label*="Reply"]',
      // Draft.js编辑器
      '.public-DraftEditor-content[contenteditable="true"]',
      '.notranslate[contenteditable="true"]'
    ];
    
    for (let selector of selectors) {
      const elements = container.querySelectorAll(selector);
      for (let element of elements) {
        if (this.isValidReplyBox(element)) {
          return element;
        }
      }
    }
    
    return null;
  }
  
  // 验证是否是有效的回复框
  isValidReplyBox(element) {
    if (!element) return false;
    
    // 基本检查
    if (element.contentEditable !== 'true' && 
        element.getAttribute('role') !== 'textbox') {
      return false;
    }
    
    // 检查可见性
    const rect = element.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) {
      return false;
    }
    
    // 检查是否在视口内
    if (rect.bottom < 0 || rect.top > window.innerHeight) {
      return false;
    }
    
    // 检查是否是Twitter的回复框
    const ariaLabel = element.getAttribute('aria-label') || '';
    const dataTestId = element.getAttribute('data-testid') || '';
    
    // Twitter特定的标识
    if (dataTestId.includes('tweetTextarea') ||
        ariaLabel.includes('推文') ||
        ariaLabel.includes('Tweet') ||
        ariaLabel.includes('回复') ||
        ariaLabel.includes('Reply') ||
        element.closest('[data-testid*="tweet"]') ||
        element.closest('[data-testid*="reply"]')) {
      return true;
    }
    
    // 检查是否在表单中
    if (element.closest('form')) {
      return true;
    }
    
    return false;
  }

  // 更新按钮状态
  updateButtonStatus(button, text) {
    const textElement = button.querySelector('.ai-button-text');
    if (textElement) {
      textElement.textContent = text;
    }
  }

  // 提取推文内容
  extractTweetContent(replyBox) {
    console.log('开始提取推文内容，回复框:', replyBox);
    
    // 方法1: 从回复框向上查找最近的推文容器
    let tweetContainer = replyBox.closest('[data-testid="tweet"]') || 
                        replyBox.closest('article') ||
                        replyBox.closest('[data-testid="cellInnerDiv"]');
    
    if (tweetContainer) {
      const tweetText = tweetContainer.querySelector('[data-testid="tweetText"]');
      if (tweetText) {
        console.log('方法1找到推文内容:', tweetText.textContent.trim());
        return tweetText.textContent.trim();
      }
    }
    
    // 方法2: 查找页面上所有可见的推文，选择最相关的
    const allTweets = document.querySelectorAll('[data-testid="tweet"] [data-testid="tweetText"], article [data-testid="tweetText"]');
    
    for (let tweet of allTweets) {
      const rect = tweet.getBoundingClientRect();
      // 检查推文是否可见
      if (rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.top < window.innerHeight) {
        console.log('方法2找到可见推文:', tweet.textContent.trim());
        return tweet.textContent.trim();
      }
    }
    
    // 方法3: 查找页面主要内容区域的推文
    const mainContent = document.querySelector('[role="main"]') || document.querySelector('[data-testid="primaryColumn"]');
    if (mainContent) {
      const mainTweet = mainContent.querySelector('[data-testid="tweetText"]');
      if (mainTweet) {
        console.log('方法3找到主要推文:', mainTweet.textContent.trim());
        return mainTweet.textContent.trim();
      }
    }
    
    // 方法4: 从URL或页面标题推断内容
    const url = window.location.href;
    if (url.includes('/status/')) {
      // 这是一个推文详情页
      const allTweetTexts = document.querySelectorAll('[data-testid="tweetText"]');
      if (allTweetTexts.length > 0) {
        // 通常第一个是主推文
        console.log('方法4找到推文详情页内容:', allTweetTexts[0].textContent.trim());
        return allTweetTexts[0].textContent.trim();
      }
    }
    
    console.log('未找到推文内容');
    return '无法获取推文内容，请手动输入回复内容。';
  }

  // 生成AI回复
  async generateAIReply(tweetContent) {
    return new Promise((resolve, reject) => {
      // 发送消息给background script
      chrome.runtime.sendMessage({
        action: 'generateReply',
        tweetContent: tweetContent
      }, (response) => {
        if (chrome.runtime.lastError) {
          reject(new Error(chrome.runtime.lastError.message));
        } else if (response.error) {
          reject(new Error(response.error));
        } else {
          resolve(response.reply);
        }
      });
    });
  }

  // 将回复插入到文本框
  insertReplyToTextbox(replyBox, reply) {
    console.log('插入回复到文本框:', reply);
    console.log('目标元素信息:', {
      tagName: replyBox.tagName,
      contentEditable: replyBox.contentEditable,
      className: replyBox.className,
      ariaLabel: replyBox.getAttribute('aria-label'),
      dataTestId: replyBox.getAttribute('data-testid')
    });
    
    // 清理回复内容，确保是纯文本
    const cleanReply = this.cleanReplyText(reply);
    console.log('清理后的回复:', cleanReply);
    
    // 确保元素可见并聚焦
    replyBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
    
    // 先点击元素确保激活
    replyBox.click();
    
    // 等待一小段时间确保激活完成
    setTimeout(() => {
      // 再次聚焦
      replyBox.focus();
      
      // 使用最原生的方式插入文本
      if (replyBox.contentEditable === 'true') {
        this.insertIntoContentEditable(replyBox, cleanReply);
      } else if (replyBox.tagName === 'INPUT' || replyBox.tagName === 'TEXTAREA') {
        this.insertIntoInputElement(replyBox, cleanReply);
      } else {
        console.log('未知元素类型，尝试通用方法');
        this.insertIntoContentEditable(replyBox, cleanReply);
      }
      
      console.log('回复插入完成');
    }, 200);
  }
  
  // 插入到contenteditable元素
  insertIntoContentEditable(element, text) {
    console.log('插入到contenteditable元素');
    
    try {
      // 方法1: 使用execCommand (最兼容)
      if (document.execCommand && document.queryCommandSupported('insertText')) {
        // 先选中所有内容
        element.focus();
        document.execCommand('selectAll', false, null);
        // 然后插入新文本
        const success = document.execCommand('insertText', false, text);
        if (success) {
          console.log('execCommand插入成功');
          this.triggerTwitterEvents(element, text);
          return;
        }
      }
      
      // 方法2: 使用Selection API
      element.focus();
      const selection = window.getSelection();
      
      // 选中所有内容
      const range = document.createRange();
      range.selectNodeContents(element);
      selection.removeAllRanges();
      selection.addRange(range);
      
      // 删除现有内容
      selection.deleteFromDocument();
      
      // 插入新内容
      const textNode = document.createTextNode(text);
      range.insertNode(textNode);
      
      // 设置光标到末尾
      range.setStartAfter(textNode);
      range.collapse(true);
      selection.removeAllRanges();
      selection.addRange(range);
      
      console.log('Selection API插入成功');
      this.triggerTwitterEvents(element, text);
      
    } catch (e) {
      console.log('高级方法失败，使用备用方法:', e);
      // 备用方法: 直接设置内容
      element.textContent = text;
      this.triggerTwitterEvents(element, text);
    }
  }
  
  // 插入到input/textarea元素
  insertIntoInputElement(element, text) {
    console.log('插入到input/textarea元素');
    
    element.focus();
    element.value = text;
    
    // 设置光标到末尾
    if (element.setSelectionRange) {
      element.setSelectionRange(text.length, text.length);
    }
    
    this.triggerBasicEvents(element, text);
  }
  
  // 触发Twitter特定的事件序列
  triggerTwitterEvents(element, text) {
    console.log('触发Twitter事件序列');
    
    // 1. 先触发focus事件
    element.dispatchEvent(new FocusEvent('focus', { bubbles: true }));
    
    // 2. 触发beforeinput事件
    element.dispatchEvent(new InputEvent('beforeinput', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: text
    }));
    
    // 3. 触发input事件 (最重要)
    element.dispatchEvent(new InputEvent('input', {
      bubbles: true,
      cancelable: true,
      inputType: 'insertText',
      data: text
    }));
    
    // 4. 触发keyup事件模拟用户输入
    element.dispatchEvent(new KeyboardEvent('keyup', {
      bubbles: true,
      cancelable: true,
      key: text.slice(-1) || ' ',
      code: 'Space'
    }));
    
    // 5. 触发change事件
    element.dispatchEvent(new Event('change', { bubbles: true }));
    
    // 6. 触发compositionend事件
    element.dispatchEvent(new CompositionEvent('compositionend', {
      bubbles: true,
      data: text
    }));
    
    // 7. 再次触发input确保检测到变化
    setTimeout(() => {
      element.dispatchEvent(new InputEvent('input', {
        bubbles: true,
        cancelable: true,
        inputType: 'insertText',
        data: text
      }));
    }, 50);
  }
  
  // 触发基本事件
  triggerBasicEvents(element, text) {
    console.log('触发基本事件');
    
    element.dispatchEvent(new Event('focus', { bubbles: true }));
    element.dispatchEvent(new Event('input', { bubbles: true }));
    element.dispatchEvent(new Event('change', { bubbles: true }));
    element.dispatchEvent(new KeyboardEvent('keyup', {
      bubbles: true,
      key: text.slice(-1) || ' '
    }));
  }
  
  // 清理回复文本
  cleanReplyText(reply) {
    if (!reply) return '';
    
    // 移除多余的空白字符和换行
    let cleaned = reply.trim();
    
    // 移除可能的HTML标签
    cleaned = cleaned.replace(/<[^>]*>/g, '');
    
    // 移除多余的空格和换行
    cleaned = cleaned.replace(/\s+/g, ' ');
    
    // 移除引号（如果AI回复被包裹在引号中）
    if ((cleaned.startsWith('"') && cleaned.endsWith('"')) || 
        (cleaned.startsWith("'") && cleaned.endsWith("'"))) {
      cleaned = cleaned.slice(1, -1);
    }
    
    return cleaned.trim();
  }
}

// 启动AI助手
const twitterAI = new TwitterAIAssistant();