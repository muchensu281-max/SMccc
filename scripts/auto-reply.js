/**
 * 抖音自动回复 v2 - 优化的 DOM 查找 + 评论区等待
 */
const puppeteer = require('puppeteer-core');
const fs = require('fs');
const path = require('path');

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

function getCookie() {
  try {
    const env = fs.readFileSync(path.join(__dirname, '..', 'server', '.env'), 'utf8');
    const m = env.match(/DOUYIN_COOKIE=(.+)/);
    return m ? m[1].trim() : '';
  } catch(e) { console.error('❌ 读取Cookie失败:', e.message); return ''; }
}

function extractAwemeId(url) {
  let m = url.match(/douyin\.com\/video\/(\d+)/i); if(m) return m[1];
  m = url.match(/douyin\.com\/note\/(\d+)/i); if(m) return m[1];
  m = url.match(/[?&]aweme_id=(\d+)/i); if(m) return m[1];
  return null;
}

const sleep = ms => new Promise(r => setTimeout(r, ms));

async function autoReply(videoUrl, winners, replyTemplate) {
  const pageUrl = videoUrl.includes('douyin.com') ? videoUrl : `https://www.douyin.com/video/${extractAwemeId(videoUrl)}`;
  const cookie = getCookie();

  console.log(`🎯 目标: ${pageUrl}`);
  console.log(`👥 中奖者: ${winners.map(w=>w.username).join(', ')}`);
  console.log(`🍪 Cookie有效: ${cookie.includes('sessionid') ? '✅' : '❌'}`);

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: false,
    defaultViewport: { width: 1280, height: 900 },
    args: ['--no-sandbox', '--disable-blink-features=AutomationControlled', '--start-maximized'],
  });

  const page = await browser.newPage();
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => false });
  });

  // Set cookie
  const cookies = cookie.split(';').map(c => c.trim()).filter(Boolean).map(p => {
    const [n, ...v] = p.split('=');
    return { name: n.trim(), value: v.join('='), domain: '.douyin.com', path: '/' };
  });
  await page.setCookie(...cookies);

  // Load page
  console.log('🌐 加载页面...');
  await page.goto(pageUrl, { waitUntil: 'networkidle2', timeout: 40000 });
  await sleep(5000);

  // Try to activate comments by clicking the comment count / tab
  console.log('🔘 尝试激活评论区...');
  try {
    // 找包含 "评论" 文字的元素并点击
    await page.evaluate(() => {
      const allEls = document.querySelectorAll('span, button, a, div');
      for (const el of allEls) {
        const t = (el.textContent || '').trim();
        if (t.includes('评论') && (t.includes('条') || t.includes('万') || t.match(/\d+/))) {
          el.click();
          return;
        }
      }
    });
    await sleep(3000);
  } catch(e) { console.log('点击评论区失败:', e.message); }

  // Wait for comment section to appear
  console.log('⏳ 等待评论区出现...');
  let commentsFound = false;
  for (let attempt = 0; attempt < 20; attempt++) {
    await page.evaluate(() => window.scrollBy(0, 400));
    await sleep(1000);
    const hasComments = await page.evaluate(() => {
      const sels = ['[class*="comment"]','[class*="reply"]','[class*="Comment"]','[class*="Reply"]'];
      return sels.some(s => document.querySelectorAll(s).length > 2);
    });
    if (hasComments) {
      console.log(`✅ 评论区已出现 (第${attempt+1}次滚动)`);
      commentsFound = true;
      break;
    }
  }

  if (!commentsFound) {
    console.log('⚠️ 未找到评论区，尝试点击页面交互...');
    // 尝试点击视频区域来触发评论加载
    await page.evaluate(() => {
      const likeBtn = document.querySelector('[class*="like"], [class*="star"], [class*="interact"]');
      if (likeBtn) likeBtn.click();
    });
    await sleep(3000);
    // 再滚动一轮
    for (let i = 0; i < 6; i++) {
      await page.evaluate(() => window.scrollBy(0, 500));
      await sleep(1000);
    }
    await sleep(2000);
  }

  await sleep(3000);

  // Debug: check comment elements
  const commentInfo = await page.evaluate(() => {
    const allEls = document.querySelectorAll('*');
    const results = [];
    for (const el of allEls) {
      const cls = (el.className || '').toString();
      if (typeof cls === 'string' && cls.length > 5 && cls.length < 100 &&
          (cls.includes('comment') || cls.includes('Comment') || cls.includes('reply') || cls.includes('Reply'))) {
        if (el.children.length > 0 && el.children[0].children && el.children[0].children.length > 2) {
          results.push(cls.substring(0, 60));
          if (results.length >= 3) break;
        }
      }
    }
    return results.length > 0 ? results : 'none';
  });
  console.log('📊 评论DOM:', JSON.stringify(commentInfo).substring(0, 200));

  // Reply to each winner
  let success = 0;
  for (let i = 0; i < winners.length; i++) {
    const w = winners[i];
    const msg = replyTemplate.replace(/\{username\}/g, w.username).replace(/\{name\}/g, w.username);
    console.log(`\n[${i+1}/${winners.length}] @${w.username}`);

    const result = await page.evaluate(async (username, message) => {
      // Find username text with tree walker
      const walker = document.createTreeWalker(document.body, 4, null, false);
      let node, userNameNode = null;
      while (node = walker.nextNode()) {
        const text = (node.textContent || '').trim();
        if (text === username || text.startsWith(username + ' ') || text.startsWith(username + '\n') || text.includes(username)) {
          userNameNode = node;
          break;
        }
      }
      if (!userNameNode) return 'NO_USERNAME:' + username;

      // Find parent comment container
      let container = userNameNode.parentElement;
      for (let j = 0; j < 30; j++) {
        if (!container) break;
        const cls = (container.className || '').toString();
        if (typeof cls === 'string' && (cls.includes('comment') || cls.includes('Comment'))) break;
        container = container.parentElement;
      }
      if (!container) return 'NO_CONTAINER';

      // Find reply button by text
      container.scrollIntoView({ block: 'center' });
      await new Promise(r => setTimeout(r, 800));

      const spans = container.querySelectorAll('span, button, div');
      let replyBtn = null;
      for (const s of spans) {
        if ((s.textContent || '').trim() === '回复' && s.offsetParent !== null) {
          replyBtn = s; break;
        }
      }
      if (!replyBtn) {
        // Try clicking the comment area to trigger reply
        const clickTarget = container.querySelector('[class*="content"], [class*="text"], p, span');
        if (clickTarget) clickTarget.click();
        await new Promise(r => setTimeout(r, 1500));
        const inputs = document.querySelectorAll('[contenteditable="true"]');
        for (const inp of inputs) {
          if (inp.offsetParent !== null) {
            inp.focus();
            document.execCommand('insertText', false, message);
            await new Promise(r => setTimeout(r, 500));
            return 'CLICKED:' + username;
          }
        }
        return 'NO_BTN:' + username;
      }

      replyBtn.click();
      await new Promise(r => setTimeout(r, 2000));

      // Find input
      let input = document.querySelector('[contenteditable="true"]');
      if (!input) {
        const allInputs = document.querySelectorAll('[contenteditable="true"], textarea');
        for (const inp of allInputs) {
          if (inp.offsetParent !== null) { input = inp; break; }
        }
      }
      if (!input) return 'NO_INPUT';

      input.focus();
      document.execCommand('selectAll', false, null);
      document.execCommand('insertText', false, message);
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 1500));

      // Find send button
      const allBtns = document.querySelectorAll('button, span, div[role="button"]');
      for (const sb of allBtns) {
        const t = (sb.textContent || '').trim();
        if ((t === '发送' || t === '发布' || t === 'Send') && sb.offsetParent !== null && !sb.disabled) {
          sb.click();
          return 'OK:' + username;
        }
      }
      return 'NO_SEND:' + username;
    }, w.username, msg);

    console.log(`  → ${result}`);
    if (result.startsWith('OK:')) success++;
    await sleep(4000);
  }

  console.log(`\n✅ ${success}/${winners.length} 已回复`);
  console.log('⏳ 等待30秒后关闭...');
  await sleep(30000);
  await browser.close();
  return { success, total: winners.length };
}

module.exports = { autoReply };

if (require.main === module) {
  const args = process.argv.slice(2);
  if (process.argv.includes('--debug')) {
    const url = args[args.indexOf('--debug') + 1] || 'https://www.douyin.com/video/7649834418584241835';
    autoReply(url, [{username:'测试用户',commentText:'测试'}], '测试回复 @{username}')
      .then(r => { console.log('完成:', r); process.exit(0); })
      .catch(e => { console.error('❌', e.message); process.exit(1); });
  } else if (args.length >= 2) {
    autoReply(args[0], JSON.parse(args[1]), args[2] || '🎉恭喜 @{username} 中奖！请24小时内联系我领奖🎁')
      .then(r => { console.log(JSON.stringify(r)); process.exit(0); })
      .catch(e => { console.error('❌', e.message); process.exit(1); });
  } else {
    console.log('用法: node auto-reply.js <URL> <winnersJSON> [template]');
    process.exit(1);
  }
}
