/**
 * Gmeek-Article-POST-LIST-TOC-20261115.js
 * Article-POST-LIST-TOC 基于 postList.json 的文章导航目录
 *      包含：上一篇、下一篇、当前文章、文章列表
 *      位置固定吸附在文章正文左侧，距离与宽度自适应
 * 20261115 版本号 2026年11月15日 发版的稳定版
 *
 * 2026年11月14日23:54:12
 *
 * 引用地址 https://blog.caicai.asia/GmeekUtils/Gmeek-Article-POST-LIST-TOC-20261115.js
**/


(function () {
    'use strict';

    var STACK_ID = 'Gmeek-Article-POST-LIST-TOC';
    var POST_LIST_URL = window.location.origin + '/postList.json';

    // 面板与正文左侧的最小间距、最大/最小宽度
    var MIN_GAP = 16;
    var MIN_WIDTH = 140;
    var MAX_WIDTH = 300;
    var MAX_WIDTH_RATIO = 0.28; // 宽度最多占视口宽度的比例
    var TOP_OFFSET = 130;       // 顶部固定偏移

    function loadResource(type, attributes) {
        var element;
        if (type === 'script') {
            element = document.createElement('script');
            element.src = attributes.src;
        } else if (type === 'link') {
            element = document.createElement('link');
            element.rel = attributes.rel;
            element.href = attributes.href;
        } else if (type === 'style') {
            element = document.createElement('style');
            element.appendChild(document.createTextNode(attributes.css));
        }
        document.head.appendChild(element);
    }

    function getMode() {
        var mode = document.documentElement.getAttribute('data-color-mode');
        if (mode === 'dark' || mode === 'light') return mode;
        return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }

    function escapeHTML(str) {
        return str.replace(/[&<>'"]/g,
            tag => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                "'": '&#39;',
                '"': '&quot;'
            }[tag] || tag)
        );
    }

    // 将 JSON 中残留的 Unicode 转义（如 \uXXXX）还原为正常字符
    function unescapeUnicode(str) {
        if (typeof str !== 'string') return str;
        return str.replace(/\\u([0-9a-fA-F]{4})/g, function (_, hex) {
            return String.fromCharCode(parseInt(hex, 16));
        });
    }

    function hsl(h, s, l) {
        return 'hsl(' + h + ', ' + s + '%, ' + l + '%)';
    }

    function hsla(h, s, l, a) {
        return 'hsla(' + h + ', ' + s + '%, ' + l + '%, ' + a + ')';
    }

    function randomHue() {
        return Math.floor(Math.random() * 360);
    }

    function injectNavStyle() {
        var css = `
        #Gmeek-Article-POST-LIST-TOC {
            position: fixed;
            top: ${TOP_OFFSET}px;
            /* left 与 width 由 JS 动态计算 */
            left: 0;
            width: 260px;

            max-height: 60vh;
            display: flex;
            flex-direction: column;
            border-radius: 14px;
            z-index: 100;
            overflow: hidden;
            scrollbar-width: thin;
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            font-size: 0.85rem;
            --base-hue: 220;
            box-sizing: border-box;
            transition: background 0.3s ease, border-color 0.3s ease, box-shadow 0.3s ease, color 0.3s ease;
        }

        #Gmeek-Article-POST-LIST-TOC[data-theme="light"] {
            background: linear-gradient(145deg, #ffffff, ${hsl(220, 45, 97)}) !important;
            border: 1px solid ${hsla(220, 45, 55, 0.22)} !important;
            box-shadow:
                0 10px 25px -5px rgba(0, 0, 0, 0.18),
                0 8px 10px -6px rgba(0, 0, 0, 0.1),
                0 0 0 1px rgba(255, 255, 255, 0.9) inset !important;
            scrollbar-color: #cbd5e1 transparent !important;
            color: #334155;
        }

        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] {
            background: linear-gradient(145deg, ${hsl(220, 24, 18)}, ${hsl(220, 30, 11)}) !important;
            border: 1px solid ${hsla(220, 60, 70, 0.28)} !important;
            box-shadow:
                0 10px 25px -5px rgba(0, 0, 0, 0.6),
                0 8px 10px -6px rgba(0, 0, 0, 0.4),
                0 0 0 1px rgba(255, 255, 255, 0.12) inset !important;
            scrollbar-color: #475569 transparent !important;
            color: #cbd5e1;
        }

        #Gmeek-Article-POST-LIST-TOC::-webkit-scrollbar { width: 6px; background-color: transparent; }
        #Gmeek-Article-POST-LIST-TOC::-webkit-scrollbar-track { background-color: transparent; }
        #Gmeek-Article-POST-LIST-TOC::-webkit-scrollbar-thumb { background-color: #cbd5e1; border-radius: 10px; }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"]::-webkit-scrollbar-thumb { background-color: #475569; }

        .gan-current {
            padding: 14px 12px;
            text-align: center;
            font-weight: 700;
            font-size: 0.9rem;
            flex-shrink: 0;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            border-bottom: 1px solid ${hsla(220, 45, 55, 0.15)};
            background: ${hsla(220, 45, 55, 0.04)};
            color: ${hsl(220, 65, 42)};
            text-shadow: 0 1px 2px ${hsla(220, 70, 30, 0.28)};
            transition: color 0.25s, text-shadow 0.25s;
        }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] .gan-current {
            border-bottom-color: ${hsla(220, 60, 70, 0.15)};
            background: ${hsla(220, 60, 70, 0.04)};
            color: ${hsl(220, 65, 68)};
            text-shadow: 0 1px 2px ${hsla(220, 70, 8, 0.45)};
        }

        .gan-header {
            display: flex;
            border-bottom: 1px solid ${hsla(220, 45, 55, 0.15)};
            flex-shrink: 0;
        }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] .gan-header {
            border-bottom-color: ${hsla(220, 60, 70, 0.15)};
        }
        
        .gan-btn {
            flex: 1; 
            padding: 10px 0;
            text-align: center;
            text-decoration: none;
            font-weight: 600;
            cursor: pointer;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            line-height: 1.2;
            color: hsl(var(--toc-hue), 65%, 42%) !important;
            text-shadow: 0 1px 2px hsla(var(--toc-hue), 70%, 30%, 0.28) !important;
            transition: color 0.25s, background-color 0.25s, text-shadow 0.25s !important;
        }
        .gan-btn:first-child:not(:only-child) { 
            border-right: 1px solid ${hsla(220, 45, 55, 0.15)}; 
        }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] .gan-btn:first-child:not(:only-child) { 
            border-right-color: ${hsla(220, 60, 70, 0.15)}; 
        }

        .gan-btn:hover:not(.gan-disabled) {
            background-color: rgba(148, 163, 184, 0.18);
            color: hsl(var(--toc-hue), 75%, 32%) !important;
            text-shadow: 0 0 10px hsla(var(--toc-hue), 90%, 50%, 0.55) !important;
        }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] .gan-btn:hover:not(.gan-disabled) {
            background-color: rgba(148, 163, 184, 0.16);
            color: hsl(var(--toc-hue), 75%, 78%) !important;
            text-shadow: 0 0 10px hsla(var(--toc-hue), 90%, 60%, 0.75) !important;
        }
        
        .gan-disabled { 
            opacity: 0.4; 
            cursor: not-allowed; 
            flex: 1;
            padding: 10px 0;
            text-align: center;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            line-height: 1.2;
        }

        .gan-list {
            flex: 1;
            overflow-y: auto;
            padding: 8px 0;
            scrollbar-width: thin;
        }

        .gan-item {
            display: block;
            padding: 4px 16px;
            text-align: center;
            text-decoration: none;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            font-size: 0.85rem;
            color: hsl(var(--toc-hue), 65%, 42%) !important;
            text-shadow: 0 1px 2px hsla(var(--toc-hue), 70%, 30%, 0.28) !important;
            transition: color 0.25s, background-color 0.25s, text-shadow 0.25s !important;
        }
        .gan-item:hover {
            background-color: rgba(148, 163, 184, 0.18);
            color: hsl(var(--toc-hue), 75%, 32%) !important;
            text-shadow: 0 0 10px hsla(var(--toc-hue), 90%, 50%, 0.55) !important;
        }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] .gan-item {
            color: hsl(var(--toc-hue), 65%, 68%) !important;
            text-shadow: 0 1px 2px hsla(var(--toc-hue), 70%, 8%, 0.45) !important;
        }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] .gan-item:hover {
            background-color: rgba(148, 163, 184, 0.16);
            color: hsl(var(--toc-hue), 75%, 78%) !important;
            text-shadow: 0 0 10px hsla(var(--toc-hue), 90%, 60%, 0.75) !important;
        }
        
        .gan-item.active {
            background-color: rgba(59, 130, 246, 0.12);
            border-left: 3px solid currentColor;
            font-weight: 600;
            padding-left: 13px; 
            padding-right: 16px;
        }
        #Gmeek-Article-POST-LIST-TOC[data-theme="dark"] .gan-item.active {
            background-color: rgba(96, 165, 250, 0.18);
        }
    `;
        loadResource('style', { css: css });
    }

    // 计算正文左边界，用于吸附定位
    function getContentLeft() {
        var el = document.getElementById('postBody') ||
            document.getElementById('content') ||
            document.querySelector('.markdown-body');
        if (el) {
            var rect = el.getBoundingClientRect();
            return rect.left;
        }
        return 0;
    }

    // 根据正文左边距与视口宽度，计算面板 left 与 width
    function layoutPanel() {
        var stack = document.getElementById(STACK_ID);
        if (!stack) return;

        var contentLeft = getContentLeft();
        var viewportWidth = window.innerWidth || document.documentElement.clientWidth;
        var maxAllowedWidth = Math.min(MAX_WIDTH, Math.floor(viewportWidth * MAX_WIDTH_RATIO));

        // 可用间隙 = 正文左边界 - 左侧最小间距
        var gap = contentLeft - MIN_GAP;

        if (gap < MIN_WIDTH) {
            // 空间不足，隐藏面板
            stack.style.display = 'none';
            return;
        }

        stack.style.display = 'flex';

        var width = Math.min(gap, maxAllowedWidth);
        width = Math.max(width, MIN_WIDTH);

        // 左边界 = 正文左边界 - 间距 - 面板宽度
        var left = contentLeft - MIN_GAP - width;
        if (left < MIN_GAP) {
            left = MIN_GAP;
            width = contentLeft - MIN_GAP * 2;
        }

        stack.style.left = left + 'px';
        stack.style.width = width + 'px';
    }

    function fetchAndRenderPostList() {
        fetch(POST_LIST_URL)
            .then(res => {
                if (!res.ok) throw new Error('网络请求失败');
                return res.json();
            })
            .then(data => {
                var articles = [];
                Object.keys(data).forEach(function (key) {
                    // 跳过非文章字段（如 labelColorDict）
                    if (key === 'labelColorDict') return;
                    var post = data[key];
                    if (!post || typeof post !== 'object') return;
                    if (!post.postTitle || !post.postUrl) return;

                    articles.push({
                        key: key,
                        title: unescapeUnicode(post.postTitle),
                        link: window.location.origin + '/' + post.postUrl.replace(/^\//, ''),
                        createdDate: post.createdDate || ''
                    });
                });

                if (!articles.length) throw new Error('未找到文章');

                // 按 createdDate 降序排列（新文章在前），同日按 key 排序
                articles.sort(function (a, b) {
                    if (a.createdDate !== b.createdDate) {
                        return a.createdDate < b.createdDate ? 1 : -1;
                    }
                    return a.key < b.key ? 1 : -1;
                });

                renderNav(articles);
            })
            .catch(err => {
                console.warn('[ArticleNav] postList 获取或解析失败: ', err);
                renderError(err.message);
            });
    }

    function renderNav(articles) {
        if (document.getElementById(STACK_ID)) return;

        var stack = document.createElement('div');
        stack.id = STACK_ID;
        stack.setAttribute('data-theme', getMode());

        var currentUrl = window.location.origin + window.location.pathname;
        var normalizedCurrentUrl = currentUrl.replace(/\/index\.html$/, '/');

        var currentIndex = articles.findIndex(a => a.link === normalizedCurrentUrl || a.link === currentUrl);

        var prevHtml = '';
        var nextHtml = '';
        var currentTitle = '未找到当前文章';

        if (currentIndex !== -1) {
            var currentArticle = articles[currentIndex];
            currentTitle = currentArticle.title;

            if (currentIndex < articles.length - 1) {
                var prevArticle = articles[currentIndex + 1];
                prevHtml = `<a class="gan-btn" href="${prevArticle.link}" title="${escapeHTML(prevArticle.title)}" style="--toc-hue: ${randomHue()};">上一篇<br>${escapeHTML(prevArticle.title.substring(0, 6))}...</a>`;
            }

            if (currentIndex > 0) {
                var nextArticle = articles[currentIndex - 1];
                nextHtml = `<a class="gan-btn" href="${nextArticle.link}" title="${escapeHTML(nextArticle.title)}" style="--toc-hue: ${randomHue()};">下一篇<br>${escapeHTML(nextArticle.title.substring(0, 6))}...</a>`;
            }
        }

        var currentHtml = `<div class="gan-current" title="${escapeHTML(currentTitle)}">${escapeHTML(currentTitle)}</div>`;

        var headerHtml = '';
        if (prevHtml || nextHtml) {
            headerHtml = `<div class="gan-header">${prevHtml}${nextHtml}</div>`;
        }

        var listHtml = '<div class="gan-list">';
        articles.forEach(function (article, index) {
            var isActive = (index === currentIndex) ? ' active' : '';
            var hue = randomHue();
            listHtml += `<a class="gan-item${isActive}" href="${article.link}" title="${escapeHTML(article.title)}" style="--toc-hue: ${hue};">${escapeHTML(article.title)}</a>`;
        });
        listHtml += '</div>';

        stack.innerHTML = currentHtml + headerHtml + listHtml;
        document.body.appendChild(stack);

        // 首次布局
        layoutPanel();

        setTimeout(() => {
            var activeItem = stack.querySelector('.gan-item.active');
            if (activeItem) {
                activeItem.scrollIntoView({ block: 'center' });
            }
        }, 100);
    }

    function renderError(msg) {
        if (document.getElementById(STACK_ID)) return;
        var stack = document.createElement('div');
        stack.id = STACK_ID;
        stack.setAttribute('data-theme', getMode());
        stack.innerHTML = `<div class="gan-current" style="color:red;">postList 加载失败<br><span style="font-size:12px">${msg}</span></div>`;
        document.body.appendChild(stack);
        layoutPanel();
    }

    function syncTheme() {
        var stack = document.getElementById(STACK_ID);
        if (!stack) return;
        stack.setAttribute('data-theme', getMode());
    }

    var resizeTimer = null;
    function onResize() {
        if (resizeTimer) clearTimeout(resizeTimer);
        resizeTimer = setTimeout(layoutPanel, 100);
    }

    function setupListeners() {
        if (window.MutationObserver) {
            var observer = new MutationObserver(syncTheme);
            observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-color-mode'] });
        }
        if (window.matchMedia) {
            window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', syncTheme);
        }
        window.addEventListener('resize', onResize);
    }

    (function init() {
        function boot() {
            injectNavStyle();
            setupListeners();
            fetchAndRenderPostList();
        }

        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', boot);
        } else {
            boot();
        }
    })();

})();