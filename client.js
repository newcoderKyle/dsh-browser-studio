window.__ModuleLoader__.load({
  id: '@local/dsh-browser-studio',
  factory(require) {
    /*
     * Browser Studio client.
     *
     * - All DSH UI is contributed through slots in apply(); the browser page
     *   itself runs in a Desktop <webview>.
     * - Functions sent with executeJavaScript() are serialized with toString(),
     *   so they must remain self-contained.
     * - The floating chat moves the single native Conversation body instead of
     *   mounting a second InputBar/editor occurrence for the same Session.
     */
    const React = require('react')
    const ReactDOM = require('react-dom')
    const h = React.createElement
    const { useState, useEffect, useLayoutEffect, useRef, useCallback, useMemo } = React

    const NS = 'browserStudio'
    const ID = '@local/dsh-browser-studio'
    const CHAT_KEY = 'dsh.browserStudio.chat.v1'
    const CHAT_LAYOUT_VERSION = 2
    const CHAT_DEFAULT_SCALE = 1.5
    const CHAT_HEADER_HEIGHT = 48
    const TAB_PREFIX = 'dsh.browserStudio.tab.v1.'
    const CHAT_ROOT_FLAGS = {
      chat: 'data-bs-floating-chat',
      collapsed: 'data-bs-floating-chat-collapsed',
      gesture: 'data-bs-floating-chat-gesture',
    }
    const CHAT_LAYOUT_ATTRIBUTES = Object.values(CHAT_ROOT_FLAGS)
    const CHAT_LAYOUT_VARS = [
      '--bs-float-chat-left',
      '--bs-float-chat-top',
      '--bs-float-chat-width',
      '--bs-float-chat-height',
    ]

    // Locale copy (zh/en objects must keep identical keys).
    const zh = {
      'browser.title': '浏览器',
      'browser.guideTitle': '浏览器',
      'browser.guideDescription': '浏览网页，支持页面批注、样式调整和全屏悬浮对话',
      'toolbar.back': '后退',
      'toolbar.forward': '前进',
      'toolbar.reload': '刷新',
      'toolbar.address': '输入网址',
      'toolbar.go': '前往',
      'toolbar.external': '在系统浏览器中打开',
      'toolbar.annotate': '页面标注',
      'toolbar.clearPage': '清除本页标注',
      'toolbar.cancelPick': '取消选择元素',
      'start.title': '输入网址开始浏览',
      'start.hint': '支持 HTTP 和 HTTPS 页面，也可以从对话中的链接打开。',
      'loading': '正在加载…',
      'desktopOnly': '浏览器工作台目前仅支持 DSH Desktop。',
      'loadFirst': '先打开一个网页再选择元素。',
      'loadError': '页面加载失败：{message}',
      'invalidUrl': '请输入有效的 HTTP 或 HTTPS 网址。',
      'pickCancelled': '已取消选择元素。',
      'picked': '评论已添加并加入对话。',
      'pickedExisting': '评论已更新并同步到对话。',
      'pickedStyled': '样式批注已添加并加入对话。',
      'attachFailed': '批注已保存，但当前对话暂时不可编辑，未能加入对话。',
      'cleared': '已清除当前页面的批注，并移出对话。',
      'pickFailed': '选择元素失败：{message}',
      'comment.placeholder': '添加评论...',
      'comment.send': '提交评论',
      'comment.openStyle': '调整样式',
      'style.placeholder': '描述这些更改...',
      'style.cancel': '取消',
      'style.textColor': '文本颜色',
      'style.background': '背景颜色',
      'style.opacity': '不透明度',
      'style.font': '字体',
      'style.fontSize': '字号',
      'style.fontWeight': '字重',
      'style.radius': '圆角',
      'style.padding': '内边距',
      'style.fontSystem': '系统默认',
      'style.fontSans': '无衬线',
      'style.fontSerif': '衬线',
      'style.fontMono': '等宽',
      'style.inherit': '继承',
      'style.reset': '重置更改',
      'style.copySelector': '复制选择器',
      'style.copied': '已复制',
      'style.clearBackground': '清除背景',
      'style.transparent': '透明',
      'style.elementActions': '元素操作',
      'chip.remove': '移除批注',
      'chip.more': '更多操作',
      'chip.focus': '定位到页面元素',
      'chip.copy': '复制评论',
      'chip.styleLabel': '样式更改',
      'chip.styles': '{count} 项样式更改',
      'chat.minimize': '最小化对话窗',
      'chat.restore': '展开悬浮对话',
      'chat.hideContent': '收起对话内容',
      'chat.showContent': '展开对话内容',
      'chat.title': '对话',
      'chat.resize': '拖动调整大小',
      'chat.drag': '拖动标题栏移动对话窗',
    }

    const en = {
      'browser.title': 'Browser',
      'browser.guideTitle': 'Browser',
      'browser.guideDescription': 'Browse web pages with annotations, style editing, and a fullscreen floating chat window',
      'toolbar.back': 'Back',
      'toolbar.forward': 'Forward',
      'toolbar.reload': 'Reload',
      'toolbar.address': 'Enter a URL',
      'toolbar.go': 'Go',
      'toolbar.external': 'Open in system browser',
      'toolbar.annotate': 'Page notes',
      'toolbar.clearPage': 'Clear page notes',
      'toolbar.cancelPick': 'Cancel element pick',
      'start.title': 'Enter a URL to start browsing',
      'start.hint': 'HTTP and HTTPS pages are supported, including links opened from chat.',
      'loading': 'Loading…',
      'desktopOnly': 'Browser Studio currently supports DSH Desktop only.',
      'loadFirst': 'Open a page before picking an element.',
      'loadError': 'Page failed to load: {message}',
      'invalidUrl': 'Enter a valid HTTP or HTTPS URL.',
      'pickCancelled': 'Element selection was cancelled.',
      'picked': 'Comment added and attached to the conversation.',
      'pickedExisting': 'Comment updated and synced to the conversation.',
      'pickedStyled': 'Style annotation added and attached to the conversation.',
      'attachFailed': 'The annotation was saved, but the conversation is not editable right now so it was not attached.',
      'cleared': 'Cleared page annotations and removed them from the conversation.',
      'pickFailed': 'Could not pick the element: {message}',
      'comment.placeholder': 'Add a comment...',
      'comment.send': 'Submit comment',
      'comment.openStyle': 'Adjust styles',
      'style.placeholder': 'Describe these changes...',
      'style.cancel': 'Cancel',
      'style.textColor': 'Text color',
      'style.background': 'Background',
      'style.opacity': 'Opacity',
      'style.font': 'Font',
      'style.fontSize': 'Font size',
      'style.fontWeight': 'Font weight',
      'style.radius': 'Corner radius',
      'style.padding': 'Padding',
      'style.fontSystem': 'System',
      'style.fontSans': 'Sans serif',
      'style.fontSerif': 'Serif',
      'style.fontMono': 'Monospace',
      'style.inherit': 'Inherit',
      'style.reset': 'Reset changes',
      'style.copySelector': 'Copy selector',
      'style.copied': 'Copied',
      'style.clearBackground': 'Clear background',
      'style.transparent': 'Transparent',
      'style.elementActions': 'Element actions',
      'chip.remove': 'Remove annotation',
      'chip.more': 'More actions',
      'chip.focus': 'Locate page element',
      'chip.copy': 'Copy comment',
      'chip.styleLabel': 'Style changes',
      'chip.styles': '{count} style change(s)',
      'chat.minimize': 'Minimize chat window',
      'chat.restore': 'Open floating chat',
      'chat.hideContent': 'Collapse conversation',
      'chat.showContent': 'Expand conversation',
      'chat.title': 'Chat',
      'chat.resize': 'Drag to resize',
      'chat.drag': 'Drag the title bar to move this window',
    }

    // Storage, URL, and floating-window geometry helpers.
    function readJson(key, fallback) {
      try {
        const raw = localStorage.getItem(key)
        return raw === null ? fallback : JSON.parse(raw)
      } catch {
        return fallback
      }
    }

    function writeJson(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)) } catch { /* storage unavailable */ }
    }

    function tabKey(sessionId, tabId) {
      return TAB_PREFIX + String(sessionId) + '.' + String(tabId)
    }

    let serial = 0
    function nextId() {
      serial += 1
      return Date.now().toString(36) + '-' + serial.toString(36) + '-' + Math.random().toString(36).slice(2, 8)
    }

    function pageKey(url) {
      try {
        const parsed = new URL(String(url || ''))
        parsed.hash = ''
        return parsed.href
      } catch {
        return String(url || '')
      }
    }

    function normalizeUrl(raw) {
      let value = String(raw || '').trim()
      if (!value) return { ok: false }
      if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(value)) value = 'https://' + value
      let parsed
      try { parsed = new URL(value) } catch { return { ok: false } }
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return { ok: false }
      if (parsed.username || parsed.password) return { ok: false }
      return { ok: true, url: parsed.href }
    }

    function inline(value, max) {
      const text = String(value || '').replace(/\s+/g, ' ').trim()
      return text.length > max ? text.slice(0, max - 1) + '…' : text
    }

    function clampNumber(value, min, max) {
      return Math.max(min, Math.min(max, value))
    }

    function isAbortError(error) {
      if (!error) return false
      return error.code === 'ERR_ABORTED' || String(error.message || error).includes('ERR_ABORTED')
    }

    function defaultChatRect() {
      const vw = Math.max(320, window.innerWidth)
      const vh = Math.max(320, window.innerHeight)
      const w = Math.min(Math.round(560 * CHAT_DEFAULT_SCALE), Math.max(300, vw - 32))
      const h = Math.min(Math.round(620 * CHAT_DEFAULT_SCALE), Math.max(280, vh - 96))
      return { x: Math.round((vw - w) / 2), y: Math.max(72, Math.round(vh - h - 28)), w, h }
    }

    function clampChatRect(rect) {
      const vw = Math.max(320, window.innerWidth)
      const vh = Math.max(320, window.innerHeight)
      const minW = Math.min(380, vw - 16)
      const minH = Math.min(260, vh - 16)
      const w = clampNumber(Number(rect.w) || 540, minW, Math.max(minW, vw - 16))
      const h = clampNumber(Number(rect.h) || 580, minH, Math.max(minH, vh - 16))
      return {
        x: clampNumber(Number.isFinite(rect.x) ? rect.x : 24, 8, Math.max(8, vw - w - 8)),
        y: clampNumber(Number.isFinite(rect.y) ? rect.y : 24, 8, Math.max(8, vh - h - 8)),
        w,
        h,
      }
    }

    function scaleChatRect(rect, factor) {
      const w = Math.round((Number(rect.w) || 540) * factor)
      const h = Math.round((Number(rect.h) || 580) * factor)
      return clampChatRect({
        x: Math.round((Number.isFinite(rect.x) ? rect.x : 24) + ((Number(rect.w) || 540) - w) / 2),
        y: Math.round((Number.isFinite(rect.y) ? rect.y : 24) + ((Number(rect.h) || 580) - h) / 2),
        w,
        h,
      })
    }

    function initialChatRect(saved) {
      if (!saved || !saved.rect) return defaultChatRect()
      if ((saved.layoutVersion || 1) < CHAT_LAYOUT_VERSION) return scaleChatRect(saved.rect, CHAT_DEFAULT_SCALE)
      return clampChatRect(saved.rect)
    }

    function syncRootFlag(root, name, enabled) {
      if (enabled) root.setAttribute(name, '')
      else root.removeAttribute(name)
    }

    function resetFloatingChatRoot(root) {
      for (const attribute of CHAT_LAYOUT_ATTRIBUTES) root.removeAttribute(attribute)
      for (const variable of CHAT_LAYOUT_VARS) root.style.removeProperty(variable)
    }

    // Annotation registry, serialization, and composer reference rendering.
    const BS_SOURCE = 'dsh-browser-annotation'
    const BS_NODE_ID = 'browser-annotation'
    const BS_CLIPBOARD = '\u200B'
    const BS_OPEN = '<dsh-browser-annotation>'
    const BS_CLOSE = '</dsh-browser-annotation>'
    const annotationRegistry = new Map()
    const annotationListeners = new Set()
    let annotationRegistryHydrated = false

    function emitAnnotationRegistry() {
      for (const listener of annotationListeners) {
        try { listener() } catch { /* listener detached */ }
      }
    }

    function hydrateAnnotationRegistry() {
      if (annotationRegistryHydrated) return
      annotationRegistryHydrated = true
      try {
        for (let index = 0; index < localStorage.length; index += 1) {
          const key = localStorage.key(index)
          if (!key || !key.startsWith(TAB_PREFIX)) continue
          const record = readJson(key, null)
          if (!record || !Array.isArray(record.annotations)) continue
          for (const annotation of record.annotations) {
            if (annotation && annotation.id && !annotationRegistry.has(annotation.id)) {
              annotationRegistry.set(annotation.id, annotation)
            }
          }
        }
      } catch { /* storage unavailable */ }
    }

    function getAnnotation(id) {
      hydrateAnnotationRegistry()
      return annotationRegistry.get(id) || null
    }

    function rememberAnnotations(list) {
      hydrateAnnotationRegistry()
      let changed = false
      for (const annotation of list || []) {
        if (!annotation || !annotation.id) continue
        annotationRegistry.set(annotation.id, annotation)
        changed = true
      }
      if (changed) emitAnnotationRegistry()
    }

    function forgetAnnotations(ids) {
      hydrateAnnotationRegistry()
      let changed = false
      for (const id of ids || []) {
        if (annotationRegistry.delete(id)) changed = true
      }
      if (changed) emitAnnotationRegistry()
    }

    function removeAnnotationsGlobally(ids) {
      hydrateAnnotationRegistry()
      const remove = new Set(Array.from(ids || [], String))
      if (remove.size === 0) return
      let changed = false
      for (const id of remove) {
        if (annotationRegistry.delete(id)) changed = true
      }
      try {
        const keys = []
        for (let index = 0; index < localStorage.length; index += 1) {
          const key = localStorage.key(index)
          if (key && key.startsWith(TAB_PREFIX)) keys.push(key)
        }
        for (const key of keys) {
          const record = readJson(key, null)
          if (!record || !Array.isArray(record.annotations)) continue
          const next = record.annotations.filter(annotation => !annotation || !remove.has(annotation.id))
          if (next.length !== record.annotations.length) {
            writeJson(key, { ...record, annotations: next })
            changed = true
          }
        }
      } catch { /* storage unavailable */ }
      if (changed) emitAnnotationRegistry()
      try {
        window.dispatchEvent(new CustomEvent('dsh-browser-studio:annotations-removed', { detail: { ids: Array.from(remove) } }))
      } catch { /* runtime lacks CustomEvent */ }
    }

    function subscribeAnnotationRegistry(listener) {
      hydrateAnnotationRegistry()
      annotationListeners.add(listener)
      return () => { annotationListeners.delete(listener) }
    }

    function annotationStyleList(annotation) {
      const changes = annotation && annotation.styleChanges && typeof annotation.styleChanges === 'object'
        ? annotation.styleChanges : {}
      const list = []
      for (const property of Object.keys(changes)) {
        const change = changes[property]
        if (!change || typeof change !== 'object') continue
        list.push({ property, before: String(change.before || ''), after: String(change.after || '') })
      }
      return list
    }

    function annotationDisplayLabel(annotation, t) {
      const note = inline(annotation && annotation.note, 18)
      if (note) return note
      if (annotationStyleList(annotation).length > 0) return t('chip.styleLabel')
      const tag = annotation && annotation.tag ? '<' + annotation.tag + '>' : ''
      return tag || t('chip.styleLabel')
    }

    function serializeAnnotation(annotation) {
      const payload = {
        kind: 'browser-annotation',
        id: annotation.id,
        page: {
          url: annotation.pageUrl || '',
          title: annotation.pageTitle || '',
        },
        element: {
          selector: annotation.selector || '',
          tag: annotation.tag || '',
          id: annotation.elementId || '',
          role: annotation.role || '',
          name: annotation.name || '',
          ariaLabel: annotation.ariaLabel || '',
          label: annotation.label || '',
          text: annotation.text || '',
          rect: annotation.rect || null,
        },
        comment: annotation.note || '',
        styleChanges: annotationStyleList(annotation),
      }
      const json = JSON.stringify(payload).replace(/</g, '\\u003c')
      return BS_OPEN + '\n' + json + '\n' + BS_CLOSE
    }

    function serializeAnnotationRef(ref) {
      const annotation = getAnnotation(ref)
      if (!annotation) return ''
      return serializeAnnotation(annotation)
    }

    function parseAnnotationPayload(raw) {
      try {
        const payload = JSON.parse(raw)
        if (!payload || payload.kind !== 'browser-annotation') return null
        return payload
      } catch {
        return null
      }
    }

    function annotationRuleData(payload) {
      const styleChanges = Array.isArray(payload.styleChanges)
        ? payload.styleChanges.filter(item => item && typeof item.property === 'string')
          .map(item => ({ property: item.property, before: String(item.before || ''), after: String(item.after || '') }))
        : []
      return {
        comment: typeof payload.comment === 'string' ? payload.comment : '',
        styleChanges,
        pageTitle: payload.page && typeof payload.page.title === 'string' ? payload.page.title : '',
        pageUrl: payload.page && typeof payload.page.url === 'string' ? payload.page.url : '',
        elementLabel: payload.element && typeof payload.element.label === 'string' ? payload.element.label : '',
      }
    }

    const annotationUserTextRule = {
      id: BS_NODE_ID,
      order: 20,
      match(text, from) {
        let cursor = Math.max(0, from)
        while (cursor < text.length) {
          const open = text.indexOf(BS_OPEN, cursor)
          if (open < 0) return undefined
          const close = text.indexOf(BS_CLOSE, open + BS_OPEN.length)
          if (close < 0) return undefined
          const payload = parseAnnotationPayload(text.slice(open + BS_OPEN.length, close).trim())
          if (payload) {
            return {
              id: BS_NODE_ID,
              start: open,
              end: close + BS_CLOSE.length,
              data: annotationRuleData(payload),
            }
          }
          cursor = close + BS_CLOSE.length
        }
        return undefined
      },
    }

    // Small shared UI primitives.
    const ICONS = {
      back: 'M12 5 7 10l5 5',
      forward: 'M8 5l5 5-5 5',
      reload: 'M15.5 6.5A6 6 0 1 0 16 13M15.5 6.5V3m0 3.5H12',
      external: 'M8 5h7v7m0-7L7 13',
      annotate: 'M5 4h10v12H5zM8 8h4M8 11h3M14 14l3 3',
      pick: 'M10 3v4m0 6v4M3 10h4m6 0h4M10 7a3 3 0 1 0 0 6 3 3 0 0 0 0-6',
      cursor: 'M5 3l9.5 7.5-4.2.6 2 4.2-2 1-2-4.2L5 15z',
      trash: 'M5 7h10M8 7V5h4v2m-6 0 1 10h6l1-10M9 9v5m2-5v5',
      comment: 'M4 5h12v8H9l-3.5 2.5V13H4z',
      x: 'M5.5 5.5l9 9M14.5 5.5l-9 9',
      file: 'M6 3h5l3 3v11H6zM11 3v3h3M8 10h4M8 13h4',
      image: 'M4 5h12v10H4zM4 13l3.5-3.5 3 3 2-2L16 14M7.5 8a1 1 0 1 0 0 .01',
      sparkles: 'M10 3l1.4 4.1L15 8.5l-3.6 1.4L10 14l-1.4-4.1L5 8.5l3.6-1.4zM16 13l.7 2 2 .7-2 .7-.7 2-.7-2-2-.7 2-.7z',
      chevron: 'M6 8l4 4 4-4',
      check: 'M4.5 10.5l3.5 3.5 7.5-8',
      model: 'M6.5 6.5h7v7h-7zM8.5 3v3.5M11.5 3v3.5M8.5 13.5V17M11.5 13.5V17M3 8.5h3.5M3 11.5h3.5M13.5 8.5H17M13.5 11.5H17',
      fullscreen: 'M4 8V4h4M12 4h4v4M16 12v4h-4M8 16H4v-4',
      chat: 'M4 5h12v8H9l-4 3v-3H4z',
      close: 'M5 5l10 10M15 5 5 15',
      minus: 'M4 10h12',
      send: 'M10 15V5m0 0L6 9m4-4 4 4',
      plus: 'M10 4v12M4 10h12',
    }

    function Icon({ name, size = 15 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 20 20', fill: 'none',
        stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round',
        'aria-hidden': true,
      }, h('path', { d: ICONS[name] || ICONS.chat }))
    }

    function EllipsisIcon({ size = 15 }) {
      return h('svg', {
        width: size, height: size, viewBox: '0 0 20 20', fill: 'currentColor', 'aria-hidden': true,
      },
        h('circle', { cx: 4, cy: 10, r: 1.45 }),
        h('circle', { cx: 10, cy: 10, r: 1.45 }),
        h('circle', { cx: 16, cy: 10, r: 1.45 }))
    }

    function copyText(text) {
      const value = String(text || '')
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        return navigator.clipboard.writeText(value).catch(() => copyTextFallback(value))
      }
      return copyTextFallback(value)
    }

    function copyTextFallback(value) {
      try {
        const area = document.createElement('textarea')
        area.value = value
        area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
        document.body.appendChild(area)
        area.select()
        document.execCommand('copy')
        area.remove()
      } catch { /* clipboard unavailable */ }
      return Promise.resolve()
    }

    function markReferenceChipOuter(root) {
      if (!root) return undefined
      let element = root.parentElement
      for (let depth = 0; element && element !== document.body && depth < 8; depth += 1) {
        if (element.classList && element.classList.contains('bs-ref-chip')) {
          element = element.parentElement
          continue
        }
        const sibling = Array.from(element.children || []).find(child =>
          !child.contains(root) && child !== root && child.textContent && child.textContent.trim().length > 0)
        if (sibling) {
          element.setAttribute('data-bs-ref-outer', '')
          sibling.setAttribute('data-bs-ref-native-label', '')
          return () => {
            try { element.removeAttribute('data-bs-ref-outer') } catch { /* detached */ }
            try { sibling.removeAttribute('data-bs-ref-native-label') } catch { /* detached */ }
          }
        }
        element = element.parentElement
      }
      return undefined
    }

    function AnnotationChip({ reference, t, deleteAnnotation, focusAnnotation }) {
      const [, setVersion] = useState(0)
      const [menuOpen, setMenuOpen] = useState(false)
      const [menuPos, setMenuPos] = useState({ left: 0, top: 0 })
      const rootRef = useRef(null)
      useEffect(() => markReferenceChipOuter(rootRef.current), [reference])
      useEffect(() => subscribeAnnotationRegistry(() => { setVersion(value => value + 1) }), [])
      useEffect(() => {
        if (!menuOpen) return undefined
        const close = event => {
          const path = typeof event.composedPath === 'function' ? event.composedPath() : []
          if (path.some(node => node && node.classList && (node.classList.contains('bs-ref-menu') || node.classList.contains('bs-ref-more')))) return
          setMenuOpen(false)
        }
        const onKey = event => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          setMenuOpen(false)
        }
        const onMove = () => { setMenuOpen(false) }
        window.addEventListener('pointerdown', close, true)
        window.addEventListener('keydown', onKey, true)
        window.addEventListener('resize', onMove)
        window.addEventListener('scroll', onMove, true)
        return () => {
          window.removeEventListener('pointerdown', close, true)
          window.removeEventListener('keydown', onKey, true)
          window.removeEventListener('resize', onMove)
          window.removeEventListener('scroll', onMove, true)
        }
      }, [menuOpen])

      const annotation = getAnnotation(reference)
      if (!annotation) {
        return h('span', { ref: rootRef, className: 'bs-ref-chip bs-ref-ghost', 'data-bs-annotation': reference, 'aria-hidden': true })
      }
      const label = annotationDisplayLabel(annotation, t)
      const styleCount = annotationStyleList(annotation).length
      const title = [annotation.note, styleCount > 0 ? t('chip.styles', { count: styleCount }) : '']
        .filter(Boolean).join('\n') || label

      const toggleMenu = event => {
        event.preventDefault()
        event.stopPropagation()
        if (menuOpen) {
          setMenuOpen(false)
          return
        }
        const rect = event.currentTarget.getBoundingClientRect()
        setMenuPos({
          left: Math.max(8, Math.min(window.innerWidth - 196, rect.right - 184)),
          top: rect.bottom + 6 + 156 > window.innerHeight ? Math.max(8, rect.top - 158) : rect.bottom + 6,
        })
        setMenuOpen(true)
      }

      const menu = menuOpen ? ReactDOM.createPortal(
        h('div', {
          className: 'bs-ref-menu', role: 'menu', style: { left: menuPos.left + 'px', top: menuPos.top + 'px' },
          onMouseDown: event => { event.preventDefault() },
          onClick: event => { event.stopPropagation() },
        },
          h('button', {
            type: 'button', role: 'menuitem', className: 'bs-ref-menu-item',
            onClick: () => { setMenuOpen(false); focusAnnotation(reference) },
          }, t('chip.focus')),
          h('button', {
            type: 'button', role: 'menuitem', className: 'bs-ref-menu-item',
            onClick: () => { setMenuOpen(false); copyText(annotation.note || '') },
          }, t('chip.copy')),
          h('button', {
            type: 'button', role: 'menuitem', className: 'bs-ref-menu-item bs-danger',
            onClick: () => { setMenuOpen(false); deleteAnnotation(reference) },
          }, t('chip.remove')),
        ), document.body) : null

      return h('span', {
        ref: rootRef, className: 'bs-ref-chip', 'data-bs-annotation': reference, title,
      },
        h('span', { className: 'bs-ref-icon' }, h(Icon, { name: 'comment', size: 13 })),
        h('span', { className: 'bs-ref-label' }, label),
        h('button', {
          type: 'button', className: 'bs-ref-btn', tabIndex: -1,
          title: t('chip.remove'), 'aria-label': t('chip.remove'),
          onMouseDown: event => { event.preventDefault() },
          onClick: event => {
            event.preventDefault()
            event.stopPropagation()
            deleteAnnotation(reference)
          },
        }, h(Icon, { name: 'x', size: 12 })),
        h('button', {
          type: 'button', className: 'bs-ref-btn bs-ref-more', tabIndex: -1,
          title: t('chip.more'), 'aria-label': t('chip.more'),
          onMouseDown: event => { event.preventDefault() },
          onClick: toggleMenu,
        }, h(EllipsisIcon, { size: 13 })),
        menu,
      )
    }

    function SentAnnotationChip({ node, t }) {
      const data = (node && node.data) || {}
      const styleCount = Array.isArray(data.styleChanges) ? data.styleChanges.length : 0
      const label = inline(data.comment, 20) || t('chip.styleLabel')
      const title = [
        data.comment,
        styleCount > 0 ? t('chip.styles', { count: styleCount }) : '',
        data.pageTitle || data.pageUrl,
      ].filter(Boolean).join('\n')
      return h('span', { className: 'bs-sent-chip', title },
        h(Icon, { name: 'comment', size: 12 }),
        h('span', { className: 'bs-sent-label' }, label))
    }

    function BrowserGuideIcon(props) {
      return h('svg', { width: 16, height: 16, viewBox: '0 0 20 20', fill: 'none', 'aria-hidden': true, ...props },
        h('rect', { x: 2, y: 3.5, width: 16, height: 12, rx: 2.5, stroke: 'currentColor', strokeWidth: 1.5 }),
        h('path', { d: 'M2 7h16', stroke: 'currentColor', strokeWidth: 1.5 }),
        h('rect', { x: 6, y: 10, width: 5, height: 3, rx: 1, stroke: 'currentColor', strokeWidth: 1.3 }),
        h('path', { d: 'M12 11.5h2l1 1v-1h-3z', fill: 'currentColor' }))
    }

    /**
     * Serialized into the page and executed by webview.executeJavaScript().
     * Keep this function self-contained: it must not reference host closures.
     */
    function dshBrowserStudioPick(options) {
      const config = options || {}
      const styleCopy = config.style || {}
      return new Promise((resolve) => {
        try {
          if (typeof window.__dshBrowserStudioPickerCancel === 'function') window.__dshBrowserStudioPickerCancel()
        } catch { /* stale picker */ }

        const PROPS = ['color', 'background-color', 'opacity', 'font-family', 'font-size', 'font-weight', 'border-radius', 'padding']
        const FONT_OPTIONS = [
          { value: 'inherit', label: styleCopy.inherit || 'Inherit' },
          { value: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif', label: styleCopy.fontSystem || 'System' },
          { value: 'Arial, Helvetica, sans-serif', label: styleCopy.fontSans || 'Sans serif' },
          { value: 'Georgia, "Times New Roman", serif', label: styleCopy.fontSerif || 'Serif' },
          { value: 'ui-monospace, SFMono-Regular, Menlo, Consolas, monospace', label: styleCopy.fontMono || 'Monospace' },
        ]
        const WEIGHT_OPTIONS = ['300', '400', '500', '600', '700', '800']
        const NUMERIC = {
          'opacity': { min: 0, max: 100, step: 1, unit: '%', toCss: n => String(Math.max(0, Math.min(1, n / 100))), fromCss: css => Math.round(parseFloat(css) * 100) },
          'font-size': { min: 8, max: 96, step: 1, unit: 'px', toCss: n => n + 'px', fromCss: css => parseFloat(css) },
          'border-radius': { min: 0, max: 48, step: 1, unit: 'px', toCss: n => n + 'px', fromCss: css => parseFloat(css) },
          'padding': { min: 0, max: 64, step: 1, unit: 'px', toCss: n => n + 'px', fromCss: css => parseFloat(css) },
        }

        const esc = value => String(value == null ? '' : value).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]))
        const clone = value => {
          try { return JSON.parse(JSON.stringify(value || {})) } catch { return {} }
        }
        const clamp = (value, min, max) => Math.max(min, Math.min(max, value))

        const overlay = document.createElement('div')
        overlay.id = '__dsh_bs_pick_overlay'
        overlay.style.cssText = [
          'position:fixed', 'display:none', 'pointer-events:none', 'z-index:2147483646',
          'box-sizing:border-box', 'border:2px solid #2563eb', 'border-radius:10px',
          'background:rgba(37,99,235,.05)',
          'box-shadow:0 0 0 1px rgba(255,255,255,.85),0 6px 22px rgba(37,99,235,.22)',
          'transition:left .08s ease,top .08s ease,width .08s ease,height .08s ease',
        ].join(';')
        const dot = document.createElement('div')
        dot.style.cssText = [
          'position:absolute', 'right:-8px', 'top:-8px', 'width:22px', 'height:22px',
          'border-radius:50%', 'background:#2563eb', 'border:2px solid rgba(255,255,255,.95)',
          'box-shadow:0 2px 8px rgba(37,99,235,.45)', 'box-sizing:border-box', 'display:none',
        ].join(';')
        overlay.appendChild(dot)
        document.documentElement.appendChild(overlay)

        const svg = {
          sliders: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/></svg>',
          arrow: '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
          spark: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.7 4.8L18.5 9l-4.8 1.7L12 15.5l-1.7-4.8L5.5 9l4.8-1.2zM18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/></svg>',
          tag: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M20 13l-7 7-9-9V4h7z"/><circle cx="7.5" cy="7.5" r="1.3" fill="currentColor" stroke="none"/></svg>',
          dots: '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="1.7"/><circle cx="12" cy="12" r="1.7"/><circle cx="19" cy="12" r="1.7"/></svg>',
          eraser: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 15l8-9 5 4-8 9H5zM9 19h10"/></svg>',
        }

        const fontOptions = FONT_OPTIONS.map(item => '<option value="' + esc(item.value) + '">' + esc(item.label) + '</option>').join('')
        const weightOptions = WEIGHT_OPTIONS.map(value => '<option value="' + value + '">' + value + '</option>').join('')
        const field = (name, control, wide) => '<div class="field' + (wide ? ' field-wide' : '') + '"><span class="field-name">' + esc(name) + '</span>' + control + '</div>'
        const colorField = (prop, name, extra) => field(name,
          '<span class="color-box"><input type="color" data-color="' + prop + '" aria-label="' + esc(name) + '"><span class="field-value" data-out="' + prop + '"></span>' + (extra || '') + '</span>')
        const numericField = (prop, name) => {
          const spec = NUMERIC[prop]
          return field(name,
            '<span class="range-box"><input type="range" data-range="' + prop + '" min="' + spec.min + '" max="' + spec.max + '" step="' + spec.step + '" aria-label="' + esc(name) + '"><input type="number" data-number="' + prop + '" min="' + spec.min + '" max="' + spec.max + '" step="' + spec.step + '" aria-label="' + esc(name) + '"><span class="unit">' + spec.unit + '</span></span>')
        }

        const commentHost = document.createElement('div')
        commentHost.id = '__dsh_bs_comment_host'
        commentHost.style.cssText = 'position:fixed;z-index:2147483647;pointer-events:auto;display:none'
        const shadow = commentHost.attachShadow({ mode: 'open' })
        shadow.innerHTML = [
          '<style>',
          ':host{all:initial;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#111827}',
          '*{box-sizing:border-box}',
          '[hidden]{display:none!important}',
          'button{font:inherit;cursor:pointer}',
          '.bubble{display:flex;align-items:center;gap:8px;min-width:min(370px,calc(100vw - 16px));max-width:min(560px,calc(100vw - 16px));height:54px;padding:0 8px 0 9px;border-radius:999px;background:#fff;border:1px solid rgba(15,23,42,.10);box-shadow:0 16px 46px rgba(15,23,42,.22),0 4px 12px rgba(15,23,42,.10)}',
          '.bubble-input{flex:1;min-width:0;height:38px;border:0;outline:0;background:transparent;color:#111827;font:500 15px/1.4 inherit;padding:0 2px}',
          '.bubble-input::placeholder,.style-input::placeholder{color:#a3a3a3}',
          '.icon-btn{flex:none;width:36px;height:36px;padding:0;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:#f4f4f5;color:#52525b;transition:background .15s,color .15s}',
          '.icon-btn:hover{background:#e9e9ec;color:#18181b}',
          '.send-btn{flex:none;width:36px;height:36px;padding:0;display:flex;align-items:center;justify-content:center;border:0;border-radius:50%;background:#d4d4d8;color:#fff;transition:background .15s,transform .15s}',
          '.send-btn[data-ready]{background:#18181b}',
          '.send-btn[data-ready]:hover{background:#000;transform:translateY(-1px)}',
          '.send-btn:disabled{opacity:.55;cursor:default;transform:none}',
          '.style-panel{width:min(410px,calc(100vw - 16px));max-height:calc(100vh - 16px);overflow:auto;padding:12px;border-radius:24px;background:#fff;border:1px solid rgba(15,23,42,.10);box-shadow:0 24px 70px rgba(15,23,42,.28),0 6px 18px rgba(15,23,42,.12);scrollbar-width:thin}',
          '.style-head{display:flex;align-items:center;gap:8px;height:48px;padding:0 2px;border-radius:15px;background:transparent;border:0}',
          '.style-input{flex:1;min-width:0;height:38px;border:0;outline:0;background:transparent;color:#111827;font:500 15px/1.4 inherit;padding:0 4px 0 0}',
          '.element-row{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:10px;padding:0 2px 0 8px}',
          '.tag-badge{display:inline-flex;align-items:center;gap:7px;min-width:0;height:30px;padding:0 10px;border-radius:9px;background:#f4f4f5;color:#3f3f46}',
          '.tag-badge code{font:600 13px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:250px}',
          '.more-btn{flex:none;width:32px;height:32px;padding:0;display:flex;align-items:center;justify-content:center;border:0;border-radius:9px;background:transparent;color:#52525b}',
          '.more-btn:hover{background:#f4f4f5;color:#18181b}',
          '.element-menu{position:relative;display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:7px 0 0;padding:7px 8px;border-radius:12px;background:#fafafa;border:1px solid rgba(15,23,42,.07)}',
          '.element-menu button{height:27px;padding:0 9px;border:0;border-radius:8px;background:#fff;color:#3f3f46;font:500 12px/1 inherit;box-shadow:0 0 0 1px rgba(15,23,42,.08)}',
          '.element-menu button:hover{background:#f4f4f5;color:#111827}',
          '.copied{margin-left:auto;color:#16a34a;font:500 11px/1 inherit}',
          '.fields{display:grid;grid-template-columns:1fr 1fr;gap:11px 12px;margin-top:13px;padding:0 2px}',
          '.field{display:flex;flex-direction:column;gap:6px;min-width:0}',
          '.field-wide{grid-column:1 / -1}',
          '.field-name{font:500 12px/1.2 inherit;color:#71717a}',
          '.color-box{display:flex;align-items:center;gap:7px;min-width:0;height:34px;padding:0 5px 0 6px;border:1px solid rgba(15,23,42,.09);border-radius:10px;background:#fafafa}',
          'input[type=color]{flex:none;width:24px;height:24px;padding:0;border:0;border-radius:7px;background:transparent;cursor:pointer;overflow:hidden}',
          'input[type=color]::-webkit-color-swatch-wrapper{padding:0}',
          'input[type=color]::-webkit-color-swatch{border:1px solid rgba(15,23,42,.12);border-radius:7px}',
          '.field-value{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:#3f3f46;font:500 11.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace}',
          '.mini-btn{flex:none;display:flex;align-items:center;justify-content:center;width:24px;height:24px;padding:0;border:0;border-radius:7px;background:transparent;color:#71717a}',
          '.mini-btn:hover{background:#f0f0f1;color:#18181b}',
          'select{width:100%;height:34px;padding:0 27px 0 10px;border:1px solid rgba(15,23,42,.09);border-radius:10px;background:#fafafa;color:#27272a;font:500 12px/1.2 inherit;outline:0;appearance:none;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 20 20\' fill=\'none\' stroke=\'%2371717a\' stroke-width=\'2\' stroke-linecap=\'round\'%3E%3Cpath d=\'m5 8 5 5 5-5\'/%3E%3C/svg%3E");background-repeat:no-repeat;background-position:right 9px center}',
          'select:focus{outline:2px solid rgba(24,24,27,.16);outline-offset:1px}',
          '.range-box{display:flex;align-items:center;gap:6px;height:34px;padding:0 7px 0 8px;border:1px solid rgba(15,23,42,.09);border-radius:10px;background:#fafafa}',
          'input[type=range]{flex:1;min-width:0;width:100%;height:4px;accent-color:#18181b}',
          'input[type=number]{flex:none;width:44px;height:25px;padding:0 4px;border:1px solid rgba(15,23,42,.10);border-radius:7px;background:#fff;color:#3f3f46;font:500 11.5px/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;text-align:center;outline:0;-moz-appearance:textfield}',
          'input[type=number]::-webkit-outer-spin-button,input[type=number]::-webkit-inner-spin-button{-webkit-appearance:none;margin:0}',
          '.unit{flex:none;color:#a1a1aa;font:500 10.5px/1 inherit}',
          '.style-foot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:14px;padding:0 2px 1px}',
          '.cancel-btn{height:34px;padding:0 14px;border:0;border-radius:10px;background:#f4f4f5;color:#3f3f46;font:500 12.5px/1 inherit}',
          '.cancel-btn:hover{background:#e9e9ec;color:#18181b}',
          '</style>',
          '<div class="bubble" id="bubble" hidden>',
          '<button type="button" class="icon-btn" data-act="toggle-style" title="' + esc(styleCopy.open || '') + '" aria-label="' + esc(styleCopy.open || '') + '">' + svg.sliders + '</button>',
          '<input class="bubble-input" id="bubbleInput" type="text" autocomplete="off" spellcheck="false" placeholder="' + esc(config.placeholder || 'Add a comment...') + '">',
          '<button type="button" class="send-btn" id="bubbleSend" data-act="submit-bubble" aria-label="' + esc(config.send || 'Submit comment') + '" title="' + esc(config.send || 'Submit comment') + '">' + svg.arrow + '</button>',
          '</div>',
          '<div class="style-panel" id="stylePanel" hidden>',
          '<div class="style-head"><button type="button" class="icon-btn" data-act="toggle-style" title="' + esc(styleCopy.open || '') + '" aria-label="' + esc(styleCopy.open || '') + '">' + svg.sliders + '</button><input class="style-input" id="styleInput" type="text" autocomplete="off" spellcheck="false" placeholder="' + esc(styleCopy.placeholder || '') + '" aria-label="' + esc(styleCopy.placeholder || '') + '"></div>',
          '<div class="element-row"><span class="tag-badge">' + svg.tag + '<code id="tagName"></code></span><button type="button" class="more-btn" data-act="toggle-element-menu" aria-label="' + esc(styleCopy.elementActions || '') + '" title="' + esc(styleCopy.elementActions || '') + '">' + svg.dots + '</button></div>',
          '<div class="element-menu" id="elementMenu" hidden><button type="button" data-act="reset-style">' + esc(styleCopy.reset || '') + '</button><button type="button" data-act="copy-selector">' + esc(styleCopy.copySelector || '') + '</button><span class="copied" id="copiedHint" hidden>' + esc(styleCopy.copied || '') + '</span></div>',
          '<div class="fields">',
          colorField('color', styleCopy.textColor || 'Text color'),
          colorField('background-color', styleCopy.background || 'Background', '<button type="button" class="mini-btn" data-act="clear-bg" title="' + esc(styleCopy.clearBackground || '') + '" aria-label="' + esc(styleCopy.clearBackground || '') + '">' + svg.eraser + '</button>'),
          field(styleCopy.font || 'Font', '<select data-select="font-family" aria-label="' + esc(styleCopy.font || 'Font') + '">' + fontOptions + '</select>', true),
          field(styleCopy.fontWeight || 'Font weight', '<select data-select="font-weight" aria-label="' + esc(styleCopy.fontWeight || 'Font weight') + '">' + weightOptions + '</select>'),
          numericField('opacity', styleCopy.opacity || 'Opacity'),
          numericField('font-size', styleCopy.fontSize || 'Font size'),
          numericField('border-radius', styleCopy.radius || 'Corner radius'),
          numericField('padding', styleCopy.padding || 'Padding'),
          '</div>',
          '<div class="style-foot"><button type="button" class="cancel-btn" data-act="cancel-style">' + esc(styleCopy.cancel || '') + '</button><button type="button" class="send-btn" id="styleSend" data-act="submit-style" aria-label="' + esc(config.send || '') + '" title="' + esc(config.send || '') + '">' + svg.arrow + '</button></div>',
          '</div>',
        ].join('')
        document.documentElement.appendChild(commentHost)

        const bubble = shadow.getElementById('bubble')
        const bubbleInput = shadow.getElementById('bubbleInput')
        const bubbleSend = shadow.getElementById('bubbleSend')
        const stylePanel = shadow.getElementById('stylePanel')
        const styleInput = shadow.getElementById('styleInput')
        const styleSend = shadow.getElementById('styleSend')
        const elementMenu = shadow.getElementById('elementMenu')
        const copiedHint = shadow.getElementById('copiedHint')
        const tagName = shadow.getElementById('tagName')
        const colorInputs = Array.from(shadow.querySelectorAll('input[type=color][data-color]'))
        const selects = Array.from(shadow.querySelectorAll('select[data-select]'))
        const ranges = Array.from(shadow.querySelectorAll('input[type=range][data-range]'))
        const numbers = Array.from(shadow.querySelectorAll('input[type=number][data-number]'))
        bubbleInput.placeholder = String(config.placeholder || 'Add a comment...')
        styleInput.placeholder = String(styleCopy.placeholder || '')

        let current = null
        let chosen = null
        let commenting = false
        let armed = false
        let done = false
        let mode = 'bubble'
        let selector = ''
        let currentStyles = {}
        let selectionInline = {}
        let panelInline = {}
        let initialComputed = {}
        let workingChanges = {}
        let bubbleNoteBeforePanel = ''

        function clean(value) {
          return String(value || '').replace(/\s+/g, ' ').trim()
        }

        function cssEscape(value) {
          if (window.CSS && typeof window.CSS.escape === 'function') return window.CSS.escape(value)
          return String(value).replace(/[^a-zA-Z0-9_-]/g, '\\$&')
        }

        function isUnique(value) {
          try { return document.querySelectorAll(value).length === 1 } catch { return false }
        }

        function selectorFor(element) {
          const tag = element.tagName ? element.tagName.toLowerCase() : 'element'
          if (element.id) {
            const idSelector = '#' + cssEscape(element.id)
            if (isUnique(idSelector)) return idSelector
          }
          const classes = Array.from(element.classList || [])
            .filter(name => name.length <= 40 && !/^[a-z0-9]{8,}$/i.test(name))
            .slice(0, 2)
          if (classes.length > 0) {
            const classSelector = tag + '.' + classes.map(cssEscape).join('.')
            if (isUnique(classSelector)) return classSelector
          }
          const parts = []
          let node = element
          let depth = 0
          while (node && node.nodeType === 1 && node !== document.documentElement && depth < 8) {
            let part = node.tagName ? node.tagName.toLowerCase() : 'element'
            if (node.id) {
              part += '#' + cssEscape(node.id)
              parts.unshift(part)
              break
            }
            const parent = node.parentElement
            if (parent) {
              const same = Array.from(parent.children).filter(child => child.tagName === node.tagName)
              if (same.length > 1) part += ':nth-of-type(' + (same.indexOf(node) + 1) + ')'
            }
            parts.unshift(part)
            node = node.parentElement
            depth += 1
          }
          return parts.join(' > ')
        }

        function describe(element) {
          const tag = element.tagName ? element.tagName.toLowerCase() : ''
          const foundSelector = selectorFor(element)
          const text = clean(element.innerText || element.textContent || '').slice(0, 320)
          const ariaLabel = clean(element.getAttribute('aria-label') || '').slice(0, 160)
          const role = clean(element.getAttribute('role') || '').slice(0, 80)
          const name = clean(element.getAttribute('name') || '').slice(0, 120)
          const label = clean(tag + (element.id ? '#' + element.id : '') + (ariaLabel ? ' · ' + ariaLabel : '')).slice(0, 160)
          const rect = element.getBoundingClientRect()
          return {
            selector: foundSelector, tag, role, name, ariaLabel,
            id: element.id || '',
            text, label,
            rect: {
              x: Math.round(rect.x), y: Math.round(rect.y),
              width: Math.round(rect.width), height: Math.round(rect.height),
            },
            url: location.href,
          }
        }

        function captureInline() {
          const snapshot = {}
          if (!chosen) return snapshot
          for (const property of PROPS) {
            snapshot[property] = {
              value: chosen.style.getPropertyValue(property),
              priority: chosen.style.getPropertyPriority(property),
            }
          }
          return snapshot
        }

        function restoreInline(snapshot) {
          if (!chosen || !snapshot) return
          for (const property of PROPS) {
            const item = snapshot[property]
            if (!item) continue
            try {
              if (item.value) chosen.style.setProperty(property, item.value, item.priority || '')
              else chosen.style.removeProperty(property)
            } catch { /* detached */ }
          }
        }

        function computedNow(property) {
          if (!chosen) return ''
          const computed = getComputedStyle(chosen)
          if (property === 'padding') return computed.paddingTop || computed.padding || ''
          return computed.getPropertyValue(property) || ''
        }

        function colorToHex(value) {
          const text = String(value || '').trim()
          if (/^#[0-9a-f]{6}$/i.test(text)) return text.toLowerCase()
          if (/^#[0-9a-f]{3}$/i.test(text)) return ('#' + text[1] + text[1] + text[2] + text[2] + text[3] + text[3]).toLowerCase()
          const match = text.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)/i)
          if (!match) return null
          return '#' + [1, 2, 3].map(index => clamp(Math.round(Number(match[index])), 0, 255).toString(16).padStart(2, '0')).join('')
        }

        function colorDisplay(value) {
          const text = String(value || '').trim()
          if (!text || text === 'transparent' || /^rgba\([^)]*,\s*0(?:\.0+)?\)$/i.test(text)) return styleCopy.transparent || 'Transparent'
          const hex = colorToHex(text)
          return hex ? hex.toUpperCase() : text
        }

        function syncSelect(select, value) {
          if (!select) return
          const text = String(value || '')
          let exists = false
          for (const option of select.options) {
            if (option.value === text) { exists = true; break }
          }
          if (!exists) {
            const option = document.createElement('option')
            option.value = text
            option.textContent = text.length > 26 ? text.slice(0, 25) + '…' : text
            select.appendChild(option)
          }
          select.value = text
        }

        function syncFieldUI(property) {
          const value = workingChanges[property] ? workingChanges[property].after : (initialComputed[property] || '')
          const colorInput = colorInputs.find(input => input.getAttribute('data-color') === property)
          const out = shadow.querySelector('[data-out="' + property + '"]')
          if (colorInput) {
            const hex = colorToHex(value) || '#ffffff'
            colorInput.value = hex
            if (out) out.textContent = colorDisplay(value)
            return
          }
          const select = selects.find(item => item.getAttribute('data-select') === property)
          if (select) {
            syncSelect(select, value)
            return
          }
          const spec = NUMERIC[property]
          if (spec) {
            let number = spec.fromCss(value)
            if (!Number.isFinite(number)) number = spec.min
            const range = ranges.find(item => item.getAttribute('data-range') === property)
            const input = numbers.find(item => item.getAttribute('data-number') === property)
            if (range) range.value = String(clamp(number, spec.min, spec.max))
            if (input) input.value = String(clamp(number, spec.min, spec.max))
          }
        }

        function syncAllControls() {
          for (const property of PROPS) syncFieldUI(property)
        }

        function applyValue(property, cssValue) {
          if (!chosen) return
          const previous = workingChanges[property]
          const before = previous ? previous.before : (initialComputed[property] || computedNow(property))
          const originalInline = previous ? previous.originalInline : ((panelInline[property] && panelInline[property].value) || '')
          const originalPriority = previous ? previous.originalPriority : ((panelInline[property] && panelInline[property].priority) || '')
          try { chosen.style.setProperty(property, String(cssValue), 'important') } catch { return }
          const after = computedNow(property)
          const normalizedBefore = property === 'background-color' ? (before || 'transparent') : before
          const normalizedAfter = property === 'background-color' ? (after || 'transparent') : after
          const unchanged = normalizedBefore === normalizedAfter
            || (/^rgba?\([^)]*,\s*0(?:\.0+)?\)$/i.test(normalizedBefore) && /^rgba?\([^)]*,\s*0(?:\.0+)?\)$/i.test(normalizedAfter))
          if (unchanged) {
            delete workingChanges[property]
            try {
              if (originalInline) chosen.style.setProperty(property, originalInline, originalPriority || '')
              else chosen.style.removeProperty(property)
            } catch { /* detached */ }
          } else {
            workingChanges[property] = {
              before: normalizedBefore,
              after: normalizedAfter,
              originalInline,
              originalPriority,
            }
          }
          syncFieldUI(property)
          updateStyleReady()
        }

        function applyNumeric(property, raw) {
          const spec = NUMERIC[property]
          if (!spec) return
          let number = Number(raw)
          if (!Number.isFinite(number)) number = spec.min
          number = clamp(number, spec.min, spec.max)
          const range = ranges.find(item => item.getAttribute('data-range') === property)
          const input = numbers.find(item => item.getAttribute('data-number') === property)
          if (range) range.value = String(number)
          if (input) input.value = String(number)
          applyValue(property, spec.toCss(number))
        }

        function isOverlayTarget(target) {
          if (!target) return false
          if (target === overlay || target === commentHost) return true
          if (target.closest && (target.closest('#__dsh_bs_marks') || target.closest('#__dsh_bs_comment_host'))) return true
          return false
        }

        function paint(element) {
          if (!element || isOverlayTarget(element)) {
            overlay.style.display = 'none'
            return
          }
          current = element
          const rect = element.getBoundingClientRect()
          overlay.style.display = 'block'
          overlay.style.left = rect.left + 'px'
          overlay.style.top = rect.top + 'px'
          overlay.style.width = Math.max(0, rect.width) + 'px'
          overlay.style.height = Math.max(0, rect.height) + 'px'
          dot.style.display = 'block'
        }

        function positionHost() {
          if (!commenting || !chosen) return
          const active = mode === 'style' ? stylePanel : bubble
          const rect = chosen.getBoundingClientRect()
          const box = active.getBoundingClientRect()
          const width = box.width || (mode === 'style' ? 410 : 370)
          const height = box.height || (mode === 'style' ? 420 : 54)
          const left = Math.max(8, Math.min(rect.right - 28, innerWidth - width - 8))
          let top = rect.top - height - 10
          if (top < 8) top = rect.bottom + 10
          if (top + height > innerHeight - 8) top = Math.max(8, innerHeight - height - 8)
          commentHost.style.left = left + 'px'
          commentHost.style.top = top + 'px'
        }

        function repaint() {
          if (current && current.isConnected) {
            paint(current)
            positionHost()
          } else if (current) {
            current = null
            overlay.style.display = 'none'
          }
        }

        function onMove(event) {
          if (!armed || commenting) return
          const element = document.elementFromPoint(event.clientX, event.clientY)
          paint(element)
        }

        function blockOutside(event) {
          if (event.composedPath && event.composedPath().includes(commentHost)) return
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation()
        }

        function removeSelectionListeners() {
          window.removeEventListener('mousemove', onMove, true)
          window.removeEventListener('pointermove', onMove, true)
          window.removeEventListener('pointerdown', select, true)
          window.removeEventListener('mousedown', select, true)
          window.removeEventListener('click', select, true)
        }

        function existingFor(foundSelector) {
          const list = Array.isArray(config.existing) ? config.existing : []
          for (const item of list) {
            if (item && item.selector === foundSelector) return item
          }
          return null
        }

        function setBubbleReady() {
          const ready = Boolean(bubbleInput.value.trim()) || Object.keys(currentStyles).length > 0
          bubbleSend.disabled = !ready
          if (ready) bubbleSend.setAttribute('data-ready', '')
          else bubbleSend.removeAttribute('data-ready')
        }

        function setStyleReady() {
          const ready = Boolean(styleInput.value.trim()) || Object.keys(workingChanges).length > 0
          styleSend.disabled = !ready
          if (ready) styleSend.setAttribute('data-ready', '')
          else styleSend.removeAttribute('data-ready')
        }

        function select(event) {
          if (commenting) return
          let element = current
          if (!element) {
            const x = Number(event.clientX)
            const y = Number(event.clientY)
            element = Number.isFinite(x) && Number.isFinite(y) && (x !== 0 || y !== 0)
              ? document.elementFromPoint(x, y)
              : (event.target && event.target.nodeType === 1 ? event.target : null)
          }
          if (!element || isOverlayTarget(element)) return
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation()
          chosen = element
          commenting = true
          armed = false
          removeSelectionListeners()
          paint(chosen)
          for (const name of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'contextmenu']) {
            window.addEventListener(name, blockOutside, true)
          }
          const info = describe(chosen)
          selector = info.selector
          tagName.textContent = '<' + info.tag + '>'
          const existing = existingFor(selector)
          currentStyles = clone(existing && existing.styleChanges)
          bubbleInput.value = existing && existing.note ? String(existing.note) : ''
          styleInput.value = bubbleInput.value
          workingChanges = clone(currentStyles)
          selectionInline = captureInline()
          panelInline = selectionInline
          mode = 'bubble'
          elementMenu.hidden = true
          copiedHint.hidden = true
          bubble.hidden = false
          stylePanel.hidden = true
          commentHost.style.display = 'block'
          setBubbleReady()
          setStyleReady()
          positionHost()
          try { bubbleInput.focus({ preventScroll: true }) } catch { try { bubbleInput.focus() } catch { /* noop */ } }
        }

        function finish(note, styles) {
          if (!chosen) return
          const result = describe(chosen)
          result.note = note
          result.styleChanges = clone(styles)
          cleanup(false)
          resolve(result)
        }

        function submitBubble() {
          const note = String(bubbleInput.value || '').trim()
          if (!note && Object.keys(currentStyles).length === 0) return
          finish(note, currentStyles)
        }

        function submitStyle() {
          const note = String(styleInput.value || '').trim()
          if (!note && Object.keys(workingChanges).length === 0) return
          finish(note, workingChanges)
        }

        function openStylePanel() {
          if (!chosen) return
          bubbleNoteBeforePanel = bubbleInput.value
          styleInput.value = bubbleNoteBeforePanel
          panelInline = captureInline()
          initialComputed = {}
          for (const property of PROPS) initialComputed[property] = computedNow(property)
          workingChanges = clone(currentStyles)
          mode = 'style'
          bubble.hidden = true
          stylePanel.hidden = false
          elementMenu.hidden = true
          copiedHint.hidden = true
          syncAllControls()
          setStyleReady()
          positionHost()
          try { styleInput.focus({ preventScroll: true }) } catch { try { styleInput.focus() } catch { /* noop */ } }
        }

        function cancelStylePanel() {
          restoreInline(panelInline)
          workingChanges = clone(currentStyles)
          bubbleInput.value = bubbleNoteBeforePanel
          styleInput.value = bubbleNoteBeforePanel
          mode = 'bubble'
          stylePanel.hidden = true
          bubble.hidden = false
          elementMenu.hidden = true
          setBubbleReady()
          setStyleReady()
          positionHost()
          try { bubbleInput.focus({ preventScroll: true }) } catch { try { bubbleInput.focus() } catch { /* noop */ } }
        }

        function collapseStylePanel() {
          bubbleInput.value = styleInput.value
          bubbleNoteBeforePanel = bubbleInput.value
          currentStyles = clone(workingChanges)
          mode = 'bubble'
          stylePanel.hidden = true
          bubble.hidden = false
          elementMenu.hidden = true
          setBubbleReady()
          setStyleReady()
          positionHost()
          try { bubbleInput.focus({ preventScroll: true }) } catch { try { bubbleInput.focus() } catch { /* noop */ } }
        }

        function resetStyle() {
          restoreInline(panelInline)
          workingChanges = clone(currentStyles)
          syncAllControls()
          setStyleReady()
          elementMenu.hidden = true
          positionHost()
        }

        function copySelector() {
          const finishCopy = () => {
            copiedHint.hidden = false
            setTimeout(() => { try { copiedHint.hidden = true } catch { /* detached */ } }, 1600)
          }
          const fallback = () => {
            try {
              const area = document.createElement('textarea')
              area.value = selector
              area.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
              document.documentElement.appendChild(area)
              area.select()
              document.execCommand('copy')
              area.remove()
              finishCopy()
            } catch { /* clipboard unavailable */ }
          }
          if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
            navigator.clipboard.writeText(selector).then(finishCopy, fallback)
          } else fallback()
        }

        function cancel() {
          if (chosen) restoreInline(selectionInline)
          cleanup(true)
          resolve(null)
        }

        function onKey(event) {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          event.stopImmediatePropagation()
          if (mode === 'style') {
            if (!elementMenu.hidden) {
              elementMenu.hidden = true
              return
            }
            cancelStylePanel()
          } else {
            cancel()
          }
        }

        function cleanup(skipRestore) {
          if (done) return
          if (skipRestore === false && chosen) { /* styles intentionally kept */ }
          done = true
          removeSelectionListeners()
          for (const name of ['pointerdown', 'mousedown', 'pointerup', 'mouseup', 'click', 'dblclick', 'contextmenu']) {
            window.removeEventListener(name, blockOutside, true)
          }
          window.removeEventListener('keydown', onKey, true)
          window.removeEventListener('scroll', repaint, true)
          window.removeEventListener('resize', repaint)
          try { overlay.remove() } catch { /* already detached */ }
          try { commentHost.remove() } catch { /* already detached */ }
          if (window.__dshBrowserStudioPickerCancel === cancel) window.__dshBrowserStudioPickerCancel = null
        }

        bubbleInput.addEventListener('input', setBubbleReady)
        styleInput.addEventListener('input', setStyleReady)
        bubbleInput.addEventListener('keydown', event => {
          event.stopPropagation()
          if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault()
            submitBubble()
          }
        })
        styleInput.addEventListener('keydown', event => {
          event.stopPropagation()
          if (event.key === 'Enter' && !event.isComposing && event.keyCode !== 229) {
            event.preventDefault()
            submitStyle()
          }
        })

        shadow.addEventListener('input', event => {
          const target = event.target
          if (!target || !chosen || mode !== 'style') return
          if (target.matches('input[type=color][data-color]')) {
            applyValue(target.getAttribute('data-color'), target.value)
          } else if (target.matches('input[data-range], input[data-number]')) {
            const property = target.getAttribute('data-range') || target.getAttribute('data-number')
            applyNumeric(property, target.value)
          }
        })

        shadow.addEventListener('change', event => {
          const target = event.target
          if (!target || !chosen || mode !== 'style') return
          if (target.matches('select[data-select]')) {
            applyValue(target.getAttribute('data-select'), target.value)
          }
        })

        shadow.addEventListener('click', event => {
          const button = event.target && event.target.closest ? event.target.closest('[data-act]') : null
          if (!button) return
          event.preventDefault()
          event.stopPropagation()
          const action = button.getAttribute('data-act')
          if (action === 'toggle-style') {
            if (mode === 'style') collapseStylePanel()
            else openStylePanel()
          }
          else if (action === 'submit-bubble') submitBubble()
          else if (action === 'cancel-style') cancelStylePanel()
          else if (action === 'submit-style') submitStyle()
          else if (action === 'toggle-element-menu') {
            elementMenu.hidden = !elementMenu.hidden
            positionHost()
          } else if (action === 'reset-style') resetStyle()
          else if (action === 'copy-selector') copySelector()
          else if (action === 'clear-bg') applyValue('background-color', 'transparent')
        })

        window.__dshBrowserStudioPickerCancel = cancel
        window.addEventListener('mousemove', onMove, true)
        window.addEventListener('pointermove', onMove, true)
        window.addEventListener('pointerdown', select, true)
        window.addEventListener('mousedown', select, true)
        window.addEventListener('click', select, true)
        window.addEventListener('keydown', onKey, true)
        window.addEventListener('scroll', repaint, true)
        window.addEventListener('resize', repaint)
        // Arm after the opening click has finished bubbling through the webview.
        setTimeout(() => { armed = true }, 0)
      })
    }

    /**
     * Serialized into the page to draw persistent numbered badges and apply
     * saved style changes. Stopping the layer restores the original inline
     * styles recorded for every applied property.
     */
    /**
     * Serialized into the page and executed by webview.executeJavaScript().
     * Keep this function self-contained: it must not reference host closures.
     */
    function dshBrowserStudioPaintMarks(items) {
      try {
        if (typeof window.__dshBrowserStudioMarksStop === 'function') window.__dshBrowserStudioMarksStop()
      } catch { /* stale layer */ }
      const rootId = '__dsh_bs_marks'
      const old = document.getElementById(rootId)
      if (old) old.remove()
      if (!Array.isArray(items) || items.length === 0) return true

      const root = document.createElement('div')
      root.id = rootId
      root.style.cssText = 'position:fixed;inset:0;pointer-events:none;z-index:2147483644;overflow:hidden'
      const entries = []
      const savedStyles = []
      for (const item of items) {
        let element = null
        try { element = document.querySelector(item.selector) } catch { element = null }
        const badge = document.createElement('div')
        badge.textContent = String(item.index || '')
        badge.style.cssText = [
          'position:fixed', 'display:none', 'pointer-events:none', 'box-sizing:border-box',
          'align-items:center', 'justify-content:center', 'width:22px', 'height:22px',
          'border-radius:50%', 'background:#2563eb', 'color:#fff',
          'border:2px solid rgba(255,255,255,.95)',
          'box-shadow:0 2px 8px rgba(37,99,235,.4)',
          'font:700 12px/1 system-ui,sans-serif',
        ].join(';')
        root.appendChild(badge)
        entries.push({ element, badge })
        if (element && item.styles && typeof item.styles === 'object') {
          for (const property of Object.keys(item.styles)) {
            const change = item.styles[property]
            if (!change || change.after === undefined || change.after === null) continue
            const originalValue = typeof change.originalInline === 'string' ? change.originalInline : ''
            const originalPriority = typeof change.originalPriority === 'string' ? change.originalPriority : ''
            try {
              savedStyles.push({ element, property, value: originalValue, priority: originalPriority })
              element.style.setProperty(property, String(change.after), 'important')
            } catch { /* detached or unsupported property */ }
          }
        }
      }
      document.documentElement.appendChild(root)

      function update() {
        for (const entry of entries) {
          const element = entry.element
          if (!element || !element.isConnected) {
            entry.badge.style.display = 'none'
            continue
          }
          const rect = element.getBoundingClientRect()
          if (rect.width <= 0 || rect.height <= 0 || rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) {
            entry.badge.style.display = 'none'
            continue
          }
          const size = 22
          const left = Math.max(2, Math.min(innerWidth - size - 2, rect.right - size / 2))
          const top = Math.max(2, Math.min(innerHeight - size - 2, rect.top - size / 2))
          entry.badge.style.display = 'flex'
          entry.badge.style.left = left + 'px'
          entry.badge.style.top = top + 'px'
        }
      }
      update()
      const timer = setInterval(update, 500)
      window.addEventListener('scroll', update, true)
      window.addEventListener('resize', update)
      window.__dshBrowserStudioMarksStop = function stopMarks() {
        clearInterval(timer)
        window.removeEventListener('scroll', update, true)
        window.removeEventListener('resize', update)
        for (let index = savedStyles.length - 1; index >= 0; index -= 1) {
          const saved = savedStyles[index]
          try {
            if (saved.value) saved.element.style.setProperty(saved.property, saved.value, saved.priority || '')
            else saved.element.style.removeProperty(saved.property)
          } catch { /* detached */ }
        }
        try { root.remove() } catch { /* already detached */ }
        window.__dshBrowserStudioMarksStop = null
      }
      return true
    }

    // Styles scoped to the plugin's browser tab and floating chat chrome.
    const CSS_TEXT = `.bs-root {
  position: relative;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  min-width: 0;
  min-height: 0;
  background: var(--dsw-alias-bg-base);
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
}
.bs-toolbar {
  display: flex;
  align-items: center;
  gap: 4px;
  min-height: 44px;
  padding: 6px 10px;
  box-sizing: border-box;
  border-bottom: 1px solid var(--dsw-alias-border-l1);
  background: var(--dsw-alias-bg-layer-1);
  flex: none;
}
.bs-tool {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 30px;
  padding: 0 6px;
  border: 1px solid transparent;
  border-radius: 9px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  font: 500 12px/1 inherit;
  transition: background-color .16s ease,color .16s ease,border-color .16s ease,transform .12s ease;
}
.bs-tool:hover:not(:disabled) {
  background: color-mix(in srgb,var(--dsw-alias-interactive-bg-hover) 86%,transparent);
  border-color: color-mix(in srgb,var(--dsw-alias-border-l1) 70%,transparent);
  color: var(--dsw-alias-label-primary);
}
.bs-tool:active:not(:disabled) {
  transform: scale(.95);
}
.bs-tool:focus {
  outline: none;
}
.bs-tool:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.bs-tool:disabled {
  opacity: .4;
  cursor: default;
}
.bs-tool[data-active] {
  background: var(--dsw-alias-interactive-bg-hover);
  border-color: color-mix(in srgb,var(--dsw-alias-border-l1) 80%,transparent);
  color: var(--dsw-alias-label-primary);
}
.bs-tool[data-warn] {
  color: var(--dsw-alias-state-warn-primary);
}
.bs-address-box {
  display: flex;
  align-items: center;
  flex: 1;
  min-width: 80px;
  height: 32px;
  border: 1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 82%,transparent);
  border-radius: 10px;
  background: var(--dsw-alias-bg-base);
  padding-right: 2px;
  transition: border-color .16s ease,box-shadow .16s ease;
}
.bs-address-box:focus-within {
  border-color: var(--dsw-alias-brand-primary);
  box-shadow: 0 0 0 3px color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent);
}
.bs-address {
  flex: 1;
  min-width: 0;
  height: 30px;
  padding: 0 10px;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--dsw-alias-label-primary);
  font: 12px/1.3 system-ui,sans-serif;
}
.bs-address::placeholder {
  color: var(--dsw-alias-label-secondary);
}
.bs-address-go {
  min-width: 26px;
  width: 26px;
  height: 26px;
  padding: 0;
}
.bs-divider {
  width: 1px;
  height: 20px;
  margin: 0 2px;
  background: var(--dsw-alias-border-l1);
  flex: none;
}
.bs-content {
  position: relative;
  flex: 1;
  min-height: 0;
  min-width: 0;
  background: var(--dsw-alias-bg-base);
  overflow: hidden;
}
.bs-viewport {
  position: absolute;
  inset: 0;
  display: flex;
  background: var(--dsw-alias-bg-base);
}
.bs-webview {
  display: flex;
  width: 100%;
  height: 100%;
  border: 0;
}
.bs-start {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 24px;
  text-align: center;
  color: var(--dsw-alias-label-secondary);
  background: var(--dsw-alias-bg-base);
}
.bs-start-title {
  font-size: 16px;
  font-weight: 600;
  color: var(--dsw-alias-label-primary);
}
.bs-start-hint {
  max-width: 360px;
  font-size: 12px;
  line-height: 1.6;
}
.bs-toast {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%);
  z-index: 66;
  max-width: min(520px,calc(100% - 24px));
  padding: 8px 12px;
  border: 1px solid var(--dsw-alias-border-l2);
  border-radius: 999px;
  background: color-mix(in srgb,var(--dsw-alias-bg-overlay) 86%,transparent);
  box-shadow: 0 12px 36px rgba(0,0,0,.22);
  color: var(--dsw-alias-label-primary);
  font-size: 12px;
  line-height: 1.45;
  pointer-events: none;
  backdrop-filter: blur(20px) saturate(150%);
}
.bs-icon-btn {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  padding: 0;
  border: 1px solid transparent;
  border-radius: 10px;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  cursor: pointer;
  transition: background-color .16s ease,color .16s ease,border-color .16s ease,transform .12s ease;
}
.bs-icon-btn:hover {
  background: color-mix(in srgb,var(--dsw-alias-interactive-bg-hover) 86%,transparent);
  border-color: color-mix(in srgb,var(--dsw-alias-border-l1) 70%,transparent);
  color: var(--dsw-alias-label-primary);
}
.bs-icon-btn:active {
  transform: scale(.94);
  background: var(--dsw-alias-interactive-bg-hover);
}
.bs-icon-btn:focus {
  outline: none;
}
.bs-icon-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.bs-icon-btn svg {
  transition: transform .18s cubic-bezier(.2,.8,.2,1);
}
.bs-collapse-btn[data-collapsed="true"] svg {
  transform: rotate(180deg);
}
.bs-float-glass {
  position: fixed;
  z-index: 64;
  box-sizing: border-box;
  border-radius: 24px;
  overflow: hidden;
  isolation: isolate;
  border: 1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 56%,transparent);
  background: linear-gradient(145deg,color-mix(in srgb,var(--dsw-alias-bg-overlay) 82%,transparent) 0%,color-mix(in srgb,var(--dsw-alias-bg-layer-1) 68%,transparent) 46%,color-mix(in srgb,var(--dsw-alias-bg-overlay) 78%,transparent) 100%),var(--dsw-alias-bg-overlay);
  box-shadow: 0 30px 80px rgba(0,0,0,.26),0 10px 28px rgba(0,0,0,.14),inset 0 1px 0 rgba(255,255,255,.56),inset 0 -1px 0 rgba(255,255,255,.12);
  backdrop-filter: blur(40px) saturate(185%) brightness(1.03);
  -webkit-backdrop-filter: blur(40px) saturate(185%) brightness(1.03);
  pointer-events: none;
  transition: top .2s cubic-bezier(.2,.8,.2,1),height .2s cubic-bezier(.2,.8,.2,1),width .2s cubic-bezier(.2,.8,.2,1),left .2s cubic-bezier(.2,.8,.2,1);
}
.bs-float-glass::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1.5px;
  background: conic-gradient(from 135deg at 50% 50%,rgba(255,255,255,.82),rgba(255,255,255,.18) 18%,rgba(255,255,255,.52) 36%,rgba(255,255,255,.06) 52%,rgba(255,255,255,.38) 72%,rgba(255,255,255,.78));
  -webkit-mask: linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite: xor;
  mask: linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  mask-composite: exclude;
  opacity: .88;
  pointer-events: none;
}
.bs-float-glass::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: radial-gradient(120% 70% at 12% -12%,rgba(255,255,255,.55) 0%,rgba(255,255,255,.16) 32%,transparent 58%),radial-gradient(70% 55% at 96% 4%,color-mix(in srgb,var(--dsw-alias-brand-primary) 14%,transparent) 0%,transparent 64%),linear-gradient(180deg,rgba(255,255,255,.14) 0%,transparent 24%,transparent 78%,rgba(255,255,255,.07) 100%);
  pointer-events: none;
}
@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
  .bs-float-glass {
    background: linear-gradient(180deg,color-mix(in srgb,var(--dsw-alias-bg-overlay) 96%,transparent),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 93%,transparent)),var(--dsw-alias-bg-overlay);
  }
}
@media (prefers-reduced-transparency:reduce) {
  .bs-float-glass {
    background: linear-gradient(180deg,color-mix(in srgb,var(--dsw-alias-bg-overlay) 96%,transparent),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 93%,transparent)),var(--dsw-alias-bg-overlay);
    backdrop-filter: none;
    -webkit-backdrop-filter: none;
  }
}
.bs-float-chrome {
  position: fixed;
  z-index: 66;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  color: var(--dsw-alias-label-primary);
  font-size: 13px;
  pointer-events: none;
  transition: top .2s cubic-bezier(.2,.8,.2,1),height .2s cubic-bezier(.2,.8,.2,1),width .2s cubic-bezier(.2,.8,.2,1),left .2s cubic-bezier(.2,.8,.2,1);
}
.bs-float-header {
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  height: 48px;
  padding: 0 12px 0 16px;
  box-sizing: border-box;
  border-bottom: 1px solid color-mix(in srgb,var(--dsw-alias-border-l1) 46%,transparent);
  border-radius: 24px 24px 0 0;
  background: linear-gradient(180deg,rgba(255,255,255,.34),rgba(255,255,255,.09) 62%,transparent);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.5);
  cursor: grab;
  user-select: none;
  touch-action: none;
  flex: none;
  pointer-events: auto;
}
.bs-float-header:active {
  cursor: grabbing;
}
.bs-float-identity {
  display: flex;
  align-items: center;
  gap: 8px;
  flex: 1;
  min-width: 0;
}
.bs-float-mark {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: 8px;
  border: 1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 16%,transparent);
  background: linear-gradient(145deg,color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,transparent),color-mix(in srgb,var(--dsw-alias-brand-primary) 9%,transparent));
  color: var(--dsw-alias-brand-primary);
  box-shadow: inset 0 1px 0 rgba(255,255,255,.42),0 1px 2px rgba(0,0,0,.08);
}
.bs-float-title {
  min-width: 0;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.2;
  letter-spacing: .01em;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.bs-float-actions {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: none;
}
html[data-bs-floating-chat] [data-conversation-content][data-conversation-variant="main"] {
  position: fixed!important;
  left: var(--bs-float-chat-left)!important;
  top: var(--bs-float-chat-top)!important;
  width: var(--bs-float-chat-width)!important;
  height: var(--bs-float-chat-height)!important;
  right: auto!important;
  bottom: auto!important;
  max-width: none!important;
  max-height: none!important;
  margin: 0!important;
  z-index: 65!important;
  box-sizing: border-box!important;
  overflow: hidden!important;
  border-radius: 0 0 24px 24px!important;
  background: transparent!important;
  --dsh-chat-content-width: min(calc(100% - 32px),880px)!important;
  --dsh-chat-bubble-max-width: calc(min(calc(100% - 32px),880px) * .702)!important;
  --dsh-composer-card-max-width: min(calc(100% - 16px),912px)!important;
  --dsh-composer-side-clearance: 8px!important;
  --dsh-composer-dock-inset: 8px!important;
  --dsh-chat-end-reserve-max: 0px!important;
  --dsh-chat-end-inset: 0px!important;
  transition: top .2s cubic-bezier(.2,.8,.2,1),height .2s cubic-bezier(.2,.8,.2,1),width .2s cubic-bezier(.2,.8,.2,1),left .2s cubic-bezier(.2,.8,.2,1);
}
html[data-bs-floating-chat-gesture] .bs-float-glass,
html[data-bs-floating-chat-gesture] .bs-float-chrome,
html[data-bs-floating-chat-gesture] [data-conversation-content][data-conversation-variant="main"] {
  transition: none!important;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] [data-width-handle] {
  display: none!important;
}
html[data-bs-floating-chat-collapsed] [data-conversation-variant="main"] [data-conversation-scroll] > :not([data-composer-seat]) {
  display: none!important;
}
html[data-bs-floating-chat-collapsed] [data-conversation-variant="main"] [data-conversation-scroll] {
  overflow-y: hidden!important;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] [data-conversation-scroll] {
  scrollbar-width: none!important;
  scrollbar-gutter: auto!important;
  margin-right: 0!important;
  overscroll-behavior: contain;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] [data-conversation-scroll]::-webkit-scrollbar {
  width: 0!important;
  height: 0!important;
  display: none!important;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] * {
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb,var(--dsw-alias-label-secondary) 30%,transparent) transparent;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] *::-webkit-scrollbar {
  width: 6px;
  height: 6px;
  background: transparent;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] *::-webkit-scrollbar-track {
  background: transparent;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] *::-webkit-scrollbar-thumb {
  min-height: 32px;
  border-radius: 999px;
  border: 2px solid transparent;
  background: color-mix(in srgb,var(--dsw-alias-label-secondary) 28%,transparent);
  background-clip: padding-box;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] *::-webkit-scrollbar-thumb:hover {
  background: color-mix(in srgb,var(--dsw-alias-label-secondary) 48%,transparent);
  background-clip: padding-box;
}
html[data-bs-floating-chat] [data-conversation-variant="main"] *::-webkit-scrollbar-corner {
  background: transparent;
}
.bs-resize {
  position: absolute;
  z-index: 66;
  right: 4px;
  bottom: 4px;
  width: 24px;
  height: 24px;
  border-radius: 9px;
  cursor: nwse-resize;
  touch-action: none;
  color: var(--dsw-alias-label-secondary);
  opacity: .64;
  pointer-events: auto;
  transition: opacity .16s ease,background-color .16s ease,color .16s ease;
}
.bs-resize::after {
  content: '';
  position: absolute;
  right: 5px;
  bottom: 5px;
  width: 12px;
  height: 12px;
  background: radial-gradient(circle at 100% 100%,currentColor 1.45px,transparent 1.95px),radial-gradient(circle at 55% 100%,currentColor 1.2px,transparent 1.7px),radial-gradient(circle at 100% 55%,currentColor 1.2px,transparent 1.7px);
}
.bs-resize:hover {
  opacity: .95;
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.bs-resize:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 1px;
}
.bs-drag-shield {
  position: fixed;
  inset: 0;
  z-index: 70;
  background: transparent;
  pointer-events: auto;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
}
.bs-drag-shield[data-gesture="move"] {
  cursor: grabbing;
}
.bs-drag-shield[data-gesture="resize"] {
  cursor: nwse-resize;
}
.bs-chat-fab {
  position: fixed;
  right: 24px;
  bottom: 24px;
  z-index: 65;
  width: 48px;
  height: 48px;
  padding: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  border: 1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 72%,transparent);
  background: linear-gradient(145deg,color-mix(in srgb,var(--dsw-alias-bg-overlay) 95%,transparent),color-mix(in srgb,var(--dsw-alias-bg-layer-1) 88%,transparent)),var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-brand-primary);
  box-shadow: 0 12px 32px rgba(0,0,0,.20),0 2px 8px rgba(0,0,0,.10),inset 0 1px 0 rgba(255,255,255,.42);
  backdrop-filter: blur(24px) saturate(145%);
  -webkit-backdrop-filter: blur(24px) saturate(145%);
  cursor: pointer;
  transition: transform .18s cubic-bezier(.2,.8,.2,1),box-shadow .18s ease;
}
.bs-chat-fab:hover {
  transform: translateY(-2px);
  box-shadow: 0 16px 38px rgba(0,0,0,.24),0 4px 12px rgba(0,0,0,.12),inset 0 1px 0 rgba(255,255,255,.48);
}
.bs-chat-fab:active {
  transform: translateY(-.5px) scale(.97);
}
.bs-chat-fab:focus {
  outline: none;
}
.bs-chat-fab:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: 3px;
}
@media (prefers-reduced-motion:reduce) {
  .bs-float-glass,.bs-float-chrome,html[data-bs-floating-chat] [data-conversation-content][data-conversation-variant="main"],.bs-icon-btn,.bs-icon-btn svg,.bs-resize,.bs-chat-fab,.bs-tool,.bs-ref-chip,.bs-ref-btn,.bs-ref-menu-item {
    transition: none!important;
  }
}

`

    const GLOBAL_CSS_TEXT = `[data-bs-ref-outer] {
  display: inline-flex!important;
  align-items: center!important;
  gap: 0!important;
  max-width: min(280px,100%)!important;
  padding: 0!important;
  margin: 0 2px 0 0!important;
  border-radius: 999px!important;
  background: transparent!important;
  color: var(--dsw-alias-label-primary)!important;
  vertical-align: middle!important;
  line-height: 1!important;
  font-size: 0!important;
  box-decoration-break: slice!important;
}
[data-bs-ref-outer]:hover {
  background: transparent!important;
}
[data-bs-ref-outer]:has(.bs-ref-ghost) {
  display: none!important;
}
[data-bs-ref-native-label] {
  display: none!important;
}
.bs-ref-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  max-width: 260px;
  height: 28px;
  box-sizing: border-box;
  padding: 0 3px 0 9px;
  border: 1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 68%,transparent);
  border-radius: 999px;
  background: color-mix(in srgb,var(--dsw-alias-bg-layer-2) 88%,transparent);
  color: var(--dsw-alias-label-primary);
  font: 500 12px/1 system-ui,sans-serif;
  vertical-align: middle;
  user-select: none;
  white-space: nowrap;
  box-shadow: 0 1px 2px rgba(0,0,0,.05),inset 0 1px 0 rgba(255,255,255,.28);
  transition: border-color .16s ease,background-color .16s ease;
}
.bs-ref-chip:hover {
  border-color: var(--dsw-alias-border-l2);
  background: color-mix(in srgb,var(--dsw-alias-bg-layer-2) 96%,transparent);
}
.bs-ref-ghost {
  display: none!important;
}
.bs-ref-icon {
  display: inline-flex;
  align-items: center;
  flex: none;
  color: var(--dsw-alias-label-secondary);
}
.bs-ref-label {
  min-width: 0;
  max-width: 158px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.bs-ref-btn {
  flex: none;
  width: 22px;
  height: 22px;
  padding: 0;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--dsw-alias-label-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  font: inherit;
  transition: background-color .16s ease,color .16s ease;
}
.bs-ref-btn:hover {
  background: var(--dsw-alias-interactive-bg-hover);
  color: var(--dsw-alias-label-primary);
}
.bs-ref-btn:focus {
  outline: none;
}
.bs-ref-btn:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -1px;
}
.bs-ref-more {
  width: 20px;
}
.bs-ref-menu {
  position: fixed;
  z-index: 2147483640;
  min-width: 184px;
  padding: 6px;
  border-radius: 14px;
  border: 1px solid var(--dsw-alias-border-l2);
  background: var(--dsw-alias-bg-overlay);
  color: var(--dsw-alias-label-primary);
  box-shadow: 0 16px 40px rgba(0,0,0,.22),0 4px 12px rgba(0,0,0,.10);
  backdrop-filter: blur(20px) saturate(150%);
  -webkit-backdrop-filter: blur(20px) saturate(150%);
  font: 13px/1.2 system-ui,sans-serif;
}
.bs-ref-menu-item {
  display: flex;
  width: 100%;
  height: 34px;
  align-items: center;
  padding: 0 10px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: inherit;
  text-align: left;
  font: 500 12.5px/1 inherit;
  cursor: pointer;
  transition: background-color .14s ease;
}
.bs-ref-menu-item:hover {
  background: var(--dsw-alias-interactive-bg-hover);
}
.bs-ref-menu-item:focus {
  outline: none;
}
.bs-ref-menu-item:focus-visible {
  outline: 2px solid var(--dsw-alias-brand-primary);
  outline-offset: -2px;
}
.bs-ref-menu-item.bs-danger {
  color: var(--dsw-alias-state-error-primary,#dc2626);
}
.bs-sent-chip {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  max-width: 260px;
  height: 24px;
  padding: 0 9px;
  margin: 0 2px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb,var(--dsw-alias-border-l2) 68%,transparent);
  background: color-mix(in srgb,var(--dsw-alias-bg-layer-2) 88%,transparent);
  color: var(--dsw-alias-label-primary);
  font: 500 12px/1 system-ui,sans-serif;
  vertical-align: middle;
  white-space: nowrap;
  user-select: none;
}
.bs-sent-label {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

`


    const PICKER_CANCEL_SCRIPT = '(function(){try{if(typeof window.__dshBrowserStudioPickerCancel==="function")window.__dshBrowserStudioPickerCancel()}catch(e){}})()'

    function focusAnnotationScript(selector) {
      return '(function(){try{var el=document.querySelector(' + JSON.stringify(selector || '') + ');if(!el)return false;el.scrollIntoView({behavior:"smooth",block:"center"});var r=el.getBoundingClientRect();var o=document.createElement("div");o.style.cssText="position:fixed;pointer-events:none;z-index:2147483646;border:2px solid #2563eb;border-radius:10px;box-shadow:0 0 0 4px rgba(37,99,235,.18);transition:opacity .4s";o.style.left=r.left+"px";o.style.top=r.top+"px";o.style.width=r.width+"px";o.style.height=r.height+"px";document.documentElement.appendChild(o);setTimeout(function(){o.style.opacity="0";setTimeout(function(){o.remove()},450)},1100);return true}catch(e){return false}})()'
    }

    function tabNavigationUrl(tab) {
      const navigation = tab && tab.navigation
      return navigation && navigation.params && typeof navigation.params.url === 'string'
        ? navigation.params.url : ''
    }

    function pickerOptions(t, existingOnPage) {
      return {
        placeholder: t('comment.placeholder'),
        send: t('comment.send'),
        style: {
          open: t('comment.openStyle'),
          placeholder: t('style.placeholder'),
          cancel: t('style.cancel'),
          textColor: t('style.textColor'),
          background: t('style.background'),
          opacity: t('style.opacity'),
          font: t('style.font'),
          fontSize: t('style.fontSize'),
          fontWeight: t('style.fontWeight'),
          radius: t('style.radius'),
          padding: t('style.padding'),
          fontSystem: t('style.fontSystem'),
          fontSans: t('style.fontSans'),
          fontSerif: t('style.fontSerif'),
          fontMono: t('style.fontMono'),
          inherit: t('style.inherit'),
          reset: t('style.reset'),
          copySelector: t('style.copySelector'),
          copied: t('style.copied'),
          clearBackground: t('style.clearBackground'),
          transparent: t('style.transparent'),
          elementActions: t('style.elementActions'),
        },
        existing: existingOnPage.map(annotation => ({
          selector: annotation.selector,
          note: annotation.note || '',
          styleChanges: annotation.styleChanges || {},
        })),
      }
    }

    function createPickedAnnotation(result, { existing, pageUrl, pageTitle, tabId, sessionId }) {
      const now = Date.now()
      if (existing) {
        return {
          ...existing,
          elementId: result.id || existing.elementId || '',
          selector: result.selector,
          tag: result.tag,
          role: result.role,
          name: result.name,
          ariaLabel: result.ariaLabel,
          label: result.label,
          text: result.text,
          rect: result.rect,
          pageUrl,
          pageTitle: pageTitle || existing.pageTitle || '',
          note: result.note,
          styleChanges: result.styleChanges || {},
          tabId,
          sessionId,
          updatedAt: now,
        }
      }
      return {
        id: nextId(),
        tabId,
        sessionId,
        selector: result.selector,
        elementId: result.id || '',
        tag: result.tag,
        role: result.role,
        name: result.name,
        ariaLabel: result.ariaLabel,
        label: result.label,
        text: result.text,
        rect: result.rect,
        pageUrl,
        pageTitle,
        note: result.note,
        styleChanges: result.styleChanges || {},
        createdAt: now,
        updatedAt: now,
      }
    }

    function BrowserToolbar({
      t, address, current, ready, picking, pageAnnotationCount,
      onAddressChange, onAddressFocus, onAddressBlur, onSubmit,
      onBack, onForward, onReload, onOpenExternal, onPick, onCancelPick, onClearPage,
    }) {
      const pickLabel = picking ? t('toolbar.cancelPick') : t('toolbar.annotate')
      return h('div', { className: 'bs-toolbar' },
        h('button', { type: 'button', className: 'bs-tool', title: t('toolbar.back'), 'aria-label': t('toolbar.back'), disabled: !current.canBack, onClick: onBack }, h(Icon, { name: 'back' })),
        h('button', { type: 'button', className: 'bs-tool', title: t('toolbar.forward'), 'aria-label': t('toolbar.forward'), disabled: !current.canForward, onClick: onForward }, h(Icon, { name: 'forward' })),
        h('button', { type: 'button', className: 'bs-tool', title: t('toolbar.reload'), 'aria-label': t('toolbar.reload'), disabled: !address && !current.url, onClick: onReload }, h(Icon, { name: 'reload' })),
        h('form', { className: 'bs-address-box', onSubmit },
          h('input', {
            className: 'bs-address', value: address, spellCheck: false,
            'aria-label': t('toolbar.address'), placeholder: t('toolbar.address'),
            onFocus: onAddressFocus, onBlur: onAddressBlur,
            onChange: event => { onAddressChange(event.currentTarget.value) },
          }),
          h('button', { type: 'submit', className: 'bs-tool bs-address-go', title: t('toolbar.go'), 'aria-label': t('toolbar.go') }, h(Icon, { name: 'send', size: 14 })),
        ),
        h('button', { type: 'button', className: 'bs-tool', title: t('toolbar.external'), 'aria-label': t('toolbar.external'), disabled: !(address || current.url), onClick: onOpenExternal }, h(Icon, { name: 'external' })),
        h('span', { className: 'bs-divider' }),
        h('button', {
          type: 'button', className: 'bs-tool', 'data-active': picking || undefined, 'data-warn': picking || undefined,
          title: pickLabel, 'aria-label': pickLabel, disabled: !ready || !current.url,
          onClick: picking ? onCancelPick : onPick,
        }, h(Icon, { name: picking ? 'close' : 'cursor' })),
        pageAnnotationCount > 0 ? h('button', {
          type: 'button', className: 'bs-tool', title: t('toolbar.clearPage'), 'aria-label': t('toolbar.clearPage'),
          onClick: onClearPage,
        }, h(Icon, { name: 'trash', size: 14 })) : null,
      )
    }

    // Browser tab component: guest lifecycle, navigation, and annotation state.
    function BrowserStudioBody(props) {
      const {
        t, sessionId, useTabInfo, attachAnnotations, detachAnnotations, observeInput,
      } = props
      const info = useTabInfo()
      const { tab, sidebar } = info
      const tabId = tab.id
      const saved = useMemo(() => readJson(tabKey(sessionId, tabId), {}), [sessionId, tabId])
      const initialParamsUrl = tabNavigationUrl(tab)
      const initialUrl = initialParamsUrl || (typeof saved.url === 'string' ? saved.url : '')

      const [address, setAddress] = useState(initialUrl)
      const [current, setCurrent] = useState({ url: '', title: '', loading: false, canBack: false, canForward: false, error: null })
      const [annotations, setAnnotations] = useState(() => Array.isArray(saved.annotations) ? saved.annotations : [])
      const [picking, setPicking] = useState(false)
      const [ready, setReady] = useState(false)
      const [fatal, setFatal] = useState(null)
      const [notice, setNotice] = useState(null)
      const [frameNotice, setFrameNotice] = useState(null)

      const viewportRef = useRef(null)
      const webviewRef = useRef(null)
      const readyRef = useRef(false)
      const desiredUrlRef = useRef(initialUrl)
      const addressFocusedRef = useRef(false)
      const pickingRef = useRef(false)
      const pickTokenRef = useRef(0)
      const annotationsRef = useRef(annotations)
      const currentRef = useRef(current)
      const addressRef = useRef(address)
      const navRevisionRef = useRef(-1)
      const initialLoadRef = useRef(false)
      const navigationSentRef = useRef(false)
      annotationsRef.current = annotations
      currentRef.current = current
      addressRef.current = address

      const desktopBridge = typeof window !== 'undefined' && window.dshDesktop && window.dshDesktop.browser
        ? window.dshDesktop.browser : undefined

      const storageKey = tabKey(sessionId, tabId)

      const persistTabRecord = useCallback(list => {
        const record = readJson(storageKey, {})
        writeJson(storageKey, {
          ...record,
          url: currentRef.current.url || addressRef.current,
          title: currentRef.current.title || record.title || '',
          annotations: list,
        })
      }, [storageKey])

      const commitAnnotations = useCallback(updater => {
        const previous = annotationsRef.current
        const next = typeof updater === 'function' ? updater(previous) : updater
        annotationsRef.current = next
        setAnnotations(next)
        rememberAnnotations(next)
        const kept = new Set(next.map(annotation => annotation.id))
        const removed = previous.filter(annotation => !kept.has(annotation.id)).map(annotation => annotation.id)
        if (removed.length > 0) forgetAnnotations(removed)
        persistTabRecord(next)
      }, [persistTabRecord])

      useEffect(() => {
        const bridge = desktopBridge
        if (!bridge) {
          setFatal('desktopOnly')
          return undefined
        }
        let disposed = false
        let lease
        let element = null
        const abort = new AbortController()
        const signal = abort.signal

        function readState() {
          if (!element || disposed) return
          let url = ''
          let title = ''
          let canBack = false
          let canForward = false
          let loading = false
          try {
            url = element.getURL() || ''
            if (url.startsWith('about:blank')) url = ''
            title = element.getTitle() || ''
            canBack = Boolean(element.canGoBack())
            canForward = Boolean(element.canGoForward())
            loading = Boolean(element.isLoading())
          } catch { /* guest changing */ }
          setCurrent(previous => {
            const next = { ...previous, url, title, loading, canBack, canForward }
            return next
          })
          if (url && !addressFocusedRef.current) setAddress(url)
        }

        function attach() {
          bridge.acquire('browser-studio:session:' + String(sessionId)).then(reservation => {
            if (disposed || abort.signal.aborted) {
              Promise.resolve(bridge.release(reservation.lease)).catch(() => {})
              return
            }
            lease = reservation.lease
            const webview = document.createElement('webview')
            webview.className = 'bs-webview'
            webview.setAttribute('name', reservation.lease)
            webview.setAttribute('partition', reservation.partition)
            webview.setAttribute('allowpopups', '')
            webview.setAttribute('src', 'about:blank#' + reservation.lease)
            webview.setAttribute('aria-label', t('browser.title'))
            element = webview
            webview.addEventListener('dom-ready', () => {
              if (disposed) return
              readyRef.current = true
              setReady(true)
              try { webview.clearHistory() } catch { /* optional */ }
              const target = desiredUrlRef.current
              if (target && !navigationSentRef.current) {
                navigationSentRef.current = true
                setCurrent(previous => ({ ...previous, loading: true, error: null }))
                Promise.resolve(webview.loadURL(target)).catch(error => {
                  if (disposed || isAbortError(error)) return
                  setFrameNotice(String(error && error.message ? error.message : error))
                })
              }
              readState()
            }, { signal })
            webview.addEventListener('did-start-navigation', event => {
              if (event && event.isMainFrame) {
                setCurrent(previous => ({ ...previous, loading: true, error: null }))
              }
            }, { signal })
            for (const name of ['did-navigate', 'did-navigate-in-page', 'did-stop-loading', 'page-title-updated']) {
              webview.addEventListener(name, () => { readState() }, { signal })
            }
            webview.addEventListener('did-fail-load', event => {
              if (event && event.isMainFrame && event.errorCode !== -3 && event.errorDescription !== 'ERR_ABORTED') {
                setFrameNotice((event.errorDescription || 'Load failed') + ' (' + event.errorCode + ')')
                setCurrent(previous => ({ ...previous, loading: false }))
              }
            }, { signal })
            for (const name of ['render-process-gone', 'destroyed']) {
              webview.addEventListener(name, () => {
                setFrameNotice('WebView process stopped')
                setCurrent(previous => ({ ...previous, loading: false }))
              }, { signal })
            }
            const host = viewportRef.current
            if (!host) {
              Promise.resolve(bridge.release(reservation.lease)).catch(() => {})
              lease = undefined
              return
            }
            host.appendChild(webview)
            webviewRef.current = webview
            if (desiredUrlRef.current) setCurrent(previous => ({ ...previous, loading: true, error: null }))
          }).catch(error => {
            if (disposed) return
            setFatal(String(error && error.message ? error.message : error))
          })
        }

        attach()
        return () => {
          disposed = true
          abort.abort()
          if (element) {
            try { element.remove() } catch { /* already detached */ }
          }
          webviewRef.current = null
          readyRef.current = false
          if (lease && bridge) Promise.resolve(bridge.release(lease)).catch(() => {})
        }
        // The guest is one per browser tab occurrence and stays alive across navigation and fullscreen changes.
        // eslint-disable-next-line react-hooks/exhaustive-deps
      }, [sessionId, tabId])

      useEffect(() => {
        if (!notice) return undefined
        const timer = setTimeout(() => { setNotice(null) }, 3200)
        return () => { clearTimeout(timer) }
      }, [notice])

      useEffect(() => {
        if (!frameNotice) return undefined
        const timer = setTimeout(() => { setFrameNotice(null) }, 5000)
        return () => { clearTimeout(timer) }
      }, [frameNotice])

      const cancelPick = useCallback(() => {
        if (!pickingRef.current) return
        pickTokenRef.current += 1
        pickingRef.current = false
        setPicking(false)
        const webview = webviewRef.current
        if (webview) {
          webview.executeJavaScript(PICKER_CANCEL_SCRIPT, false).catch(() => {})
        }
      }, [])

      useEffect(() => {
        if (!picking) return undefined
        const onKeyDown = event => {
          if (event.key !== 'Escape') return
          event.preventDefault()
          event.stopPropagation()
          cancelPick()
        }
        window.addEventListener('keydown', onKeyDown, true)
        return () => { window.removeEventListener('keydown', onKeyDown, true) }
      }, [picking, cancelPick])

      useEffect(() => {
        rememberAnnotations(annotationsRef.current.map(annotation => ({
          ...annotation,
          tabId: annotation.tabId || tabId,
          sessionId: annotation.sessionId || sessionId,
        })))
      }, [sessionId, tabId])

      useEffect(() => {
        persistTabRecord(annotationsRef.current)
      }, [current.url, current.title, address, persistTabRecord])

      useEffect(() => {
        const onRemoved = event => {
          const ids = Array.isArray(event.detail && event.detail.ids) ? event.detail.ids : []
          if (ids.length === 0) return
          const remove = new Set(ids)
          const next = annotationsRef.current.filter(annotation => !remove.has(annotation.id))
          if (next.length === annotationsRef.current.length) return
          annotationsRef.current = next
          setAnnotations(next)
        }
        window.addEventListener('dsh-browser-studio:annotations-removed', onRemoved)
        return () => { window.removeEventListener('dsh-browser-studio:annotations-removed', onRemoved) }
      }, [])

      useEffect(() => {
        const onFocus = event => {
          const id = event.detail && event.detail.id
          if (!id) return
          const annotation = annotationsRef.current.find(item => item.id === id)
          if (!annotation) return
          if (pageKey(annotation.pageUrl || '') !== pageKey(currentRef.current.url || '')) return
          const webview = webviewRef.current
          if (!webview || !readyRef.current) return
          const script = focusAnnotationScript(annotation.selector)
          Promise.resolve(webview.executeJavaScript(script, false)).catch(() => {})
        }
        window.addEventListener('dsh-browser-studio:focus-annotation', onFocus)
        return () => { window.removeEventListener('dsh-browser-studio:focus-annotation', onFocus) }
      }, [])

      const loadUrl = useCallback(raw => {
        const normalized = normalizeUrl(raw)
        if (!normalized.ok) {
          setNotice(t('invalidUrl'))
          return
        }
        cancelPick()
        desiredUrlRef.current = normalized.url
        setAddress(normalized.url)
        setFrameNotice(null)
        setNotice(null)
        setCurrent(previous => ({ ...previous, loading: true, error: null }))
        const webview = webviewRef.current
        if (webview && readyRef.current) {
          navigationSentRef.current = true
          Promise.resolve(webview.loadURL(normalized.url)).catch(error => {
            if (isAbortError(error)) return
            setFrameNotice(String(error && error.message ? error.message : error))
          })
        }
      }, [cancelPick, t])

      useEffect(() => {
        const navigation = tab.navigation
        if (!navigation) return
        if (navigation.revision === navRevisionRef.current) return
        navRevisionRef.current = navigation.revision
        const paramsUrl = tabNavigationUrl(tab)
        if (paramsUrl) loadUrl(paramsUrl)
      }, [tab.navigation, loadUrl])

      useEffect(() => {
        if (initialLoadRef.current) return
        initialLoadRef.current = true
        const paramsUrl = tabNavigationUrl(tab)
        if (!paramsUrl && initialUrl) loadUrl(initialUrl)
      }, [initialUrl, loadUrl, tab.navigation])

      useEffect(() => {
        cancelPick()
      }, [current.url, cancelPick])

      useEffect(() => {
        const webview = webviewRef.current
        if (!webview || !ready || !current.url) return
        const key = pageKey(current.url)
        const items = annotations
          .filter(annotation => pageKey(annotation.pageUrl || '') === key)
          .map((annotation, index) => ({
            selector: annotation.selector,
            index: index + 1,
            styles: annotation.styleChanges || {},
          }))
        const script = '(' + dshBrowserStudioPaintMarks.toString() + ')(' + JSON.stringify(items) + ')'
        Promise.resolve(webview.executeJavaScript(script, false)).catch(() => {})
      }, [annotations, current.url, ready, current.loading])

      const goBack = useCallback(() => {
        cancelPick()
        setFrameNotice(null)
        const webview = webviewRef.current
        if (webview && readyRef.current) { try { webview.goBack() } catch { /* no history */ } }
      }, [cancelPick])
      const goForward = useCallback(() => {
        cancelPick()
        setFrameNotice(null)
        const webview = webviewRef.current
        if (webview && readyRef.current) { try { webview.goForward() } catch { /* no history */ } }
      }, [cancelPick])
      const reload = useCallback(() => {
        cancelPick()
        setFrameNotice(null)
        setNotice(null)
        const webview = webviewRef.current
        if (webview && readyRef.current) { try { webview.reload() } catch { /* no page */ } }
      }, [cancelPick])
      const openExternal = useCallback(() => {
        const parsed = normalizeUrl(addressRef.current || currentRef.current.url)
        if (parsed.ok) window.open(parsed.url, '_blank', 'noopener,noreferrer')
      }, [])

      const pageAnnotations = useMemo(() => {
        const key = pageKey(current.url)
        return key ? annotations.filter(annotation => pageKey(annotation.pageUrl || '') === key) : []
      }, [annotations, current.url])

      const pickElement = useCallback(async () => {
        const webview = webviewRef.current
        if (!webview || !readyRef.current || !currentRef.current.url) {
          setNotice(t('loadFirst'))
          return
        }
        if (pickingRef.current) return
        pickingRef.current = true
        setPicking(true)
        const token = ++pickTokenRef.current
        try {
          const key = pageKey(currentRef.current.url)
          const existingOnPage = annotationsRef.current.filter(annotation => pageKey(annotation.pageUrl || '') === key)
          const options = pickerOptions(t, existingOnPage)
          const script = '(' + dshBrowserStudioPick.toString() + ')(' + JSON.stringify(options) + ')'
          const result = await webview.executeJavaScript(script, true)
          if (token !== pickTokenRef.current) return
          if (!result) {
            setNotice(t('pickCancelled'))
            return
          }
          const pageUrl = pageKey(currentRef.current.url)
          const existing = annotationsRef.current.find(item =>
            item.selector === result.selector && pageKey(item.pageUrl || '') === pageUrl)
          const annotation = createPickedAnnotation(result, {
            existing,
            pageUrl,
            pageTitle: currentRef.current.title || '',
            tabId,
            sessionId,
          })
          if (existing) {
            commitAnnotations(previous => previous.map(item => item.id === existing.id ? annotation : item))
          } else {
            commitAnnotations(previous => [...previous, annotation])
          }
          const attached = typeof attachAnnotations === 'function' ? attachAnnotations([annotation.id]) : false
          if (!attached) {
            setNotice(t('attachFailed'))
          } else if (existing) {
            setNotice(t('pickedExisting'))
          } else {
            setNotice(t(annotationStyleList(annotation).length > 0 && !annotation.note ? 'pickedStyled' : 'picked'))
          }
        } catch (error) {
          if (token === pickTokenRef.current) {
            setNotice(t('pickFailed', { message: String(error && error.message ? error.message : error) }))
          }
        } finally {
          if (token === pickTokenRef.current) {
            pickingRef.current = false
            setPicking(false)
          }
        }
      }, [t, attachAnnotations, commitAnnotations, sessionId, tabId])

      const clearPageAnnotations = useCallback(() => {
        const key = pageKey(currentRef.current.url)
        if (!key) return
        const ids = annotationsRef.current
          .filter(annotation => pageKey(annotation.pageUrl || '') === key)
          .map(annotation => annotation.id)
        if (ids.length === 0) return
        if (typeof detachAnnotations === 'function') detachAnnotations(ids)
        else commitAnnotations(previous => previous.filter(annotation => pageKey(annotation.pageUrl || '') !== key))
        setNotice(t('cleared'))
      }, [t, detachAnnotations, commitAnnotations])

      const submitAddress = event => {
        event.preventDefault()
        loadUrl(addressRef.current)
      }

      const showFloating = Boolean(sidebar.fullscreen) && tab.visible
      const toast = frameNotice
        ? h('div', { className: 'bs-toast', role: 'status' }, t('loadError', { message: frameNotice }))
        : notice ? h('div', { className: 'bs-toast', role: 'status' }, notice) : null

      return h(React.Fragment, null,
        h('div', { className: 'bs-root' },
          h(BrowserToolbar, {
            t, address, current, ready, picking,
            pageAnnotationCount: pageAnnotations.length,
            onAddressChange: setAddress,
            onAddressFocus: () => { addressFocusedRef.current = true },
            onAddressBlur: () => { addressFocusedRef.current = false },
            onSubmit: submitAddress,
            onBack: goBack,
            onForward: goForward,
            onReload: reload,
            onOpenExternal: openExternal,
            onPick: pickElement,
            onCancelPick: cancelPick,
            onClearPage: clearPageAnnotations,
          }),
          fatal
            ? h('div', { className: 'bs-start' }, h('div', { className: 'bs-start-title' }, t(fatal === 'desktopOnly' ? 'desktopOnly' : 'loadError', { message: fatal })))
            : h('div', { className: 'bs-content' },
              h('div', { className: 'bs-viewport', ref: viewportRef }),
              !initialUrl && !current.url ? h('div', { className: 'bs-start' },
                h('div', { className: 'bs-start-title' }, t('start.title')),
                h('div', { className: 'bs-start-hint' }, t('start.hint')),
              ) : null,
              current.loading && !current.url ? h('div', { className: 'bs-start' },
                h('div', { className: 'bs-start-title' }, t('loading')),
              ) : null,
            ),
          showFloating ? h(FloatingChat, { t, observeInput }) : null,
        ),
        toast ? ReactDOM.createPortal(toast, document.body) : null,
      )
    }

    // Floating chat controller: persisted state, DOM layout, input observation,
    // pointer gestures, and chrome rendering.
    function usePersistentFloatingChatState() {
      const saved = useMemo(() => readJson(CHAT_KEY, null), [])
      const [rect, setRect] = useState(() => initialChatRect(saved))
      const [minimized, setMinimized] = useState(Boolean(saved && (saved.minimized || saved.collapsed)))
      const [contentCollapsed, setContentCollapsed] = useState(Boolean(saved && saved.contentCollapsed))

      useEffect(() => {
        writeJson(CHAT_KEY, { rect, minimized, contentCollapsed, layoutVersion: CHAT_LAYOUT_VERSION })
      }, [rect, minimized, contentCollapsed])

      useEffect(() => {
        const onWindowResize = () => { setRect(current => clampChatRect(current)) }
        window.addEventListener('resize', onWindowResize)
        return () => { window.removeEventListener('resize', onWindowResize) }
      }, [])

      return { rect, setRect, minimized, setMinimized, contentCollapsed, setContentCollapsed }
    }

    function useComposerSeatHeight(minimized) {
      const [height, setHeight] = useState(0)
      useLayoutEffect(() => {
        if (minimized) return undefined
        const seat = document.querySelector('[data-conversation-variant="main"] [data-composer-seat]')
        if (!seat) return undefined
        const measure = () => {
          const next = Math.ceil(seat.getBoundingClientRect().height)
          setHeight(previous => previous === next ? previous : next)
        }
        measure()
        if (typeof ResizeObserver !== 'function') {
          window.addEventListener('resize', measure)
          return () => { window.removeEventListener('resize', measure) }
        }
        const observer = new ResizeObserver(measure)
        observer.observe(seat)
        return () => { observer.disconnect() }
      }, [minimized])
      return height
    }

    function useFloatingChatLayout({ minimized, contentCollapsed, gesture, rect, panelTop, panelHeight }) {
      useLayoutEffect(() => {
        const root = document.documentElement
        if (minimized) {
          resetFloatingChatRoot(root)
          return undefined
        }
        syncRootFlag(root, CHAT_ROOT_FLAGS.chat, true)
        syncRootFlag(root, CHAT_ROOT_FLAGS.collapsed, contentCollapsed)
        syncRootFlag(root, CHAT_ROOT_FLAGS.gesture, Boolean(gesture))
        root.style.setProperty(CHAT_LAYOUT_VARS[0], rect.x + 'px')
        root.style.setProperty(CHAT_LAYOUT_VARS[1], (panelTop + CHAT_HEADER_HEIGHT) + 'px')
        root.style.setProperty(CHAT_LAYOUT_VARS[2], rect.w + 'px')
        root.style.setProperty(CHAT_LAYOUT_VARS[3], Math.max(0, panelHeight - CHAT_HEADER_HEIGHT) + 'px')
        return () => { resetFloatingChatRoot(root) }
      }, [minimized, contentCollapsed, gesture, panelTop, panelHeight, rect.x, rect.w])
    }

    function useAutoExpandOnSubmit({ minimized, observeInput, setContentCollapsed }) {
      // Observe the native Session store directly so even a short-lived
      // sending phase expands a collapsed transcript before React re-renders.
      useEffect(() => {
        if (minimized || typeof observeInput !== 'function') return undefined
        return observeInput((phase, previousPhase) => {
          if (previousPhase === 'plain' && phase !== 'plain') setContentCollapsed(false)
        })
      }, [minimized, observeInput, setContentCollapsed])
    }

    function useFloatingChatGestures(rect, setRect) {
      const [gesture, setGesture] = useState(null)
      const rectRef = useRef(rect)
      const cleanupRef = useRef(null)
      rectRef.current = rect

      useEffect(() => () => {
        const cleanup = cleanupRef.current
        cleanupRef.current = null
        if (cleanup) cleanup()
      }, [])

      const beginGesture = (event, kind, update) => {
        if (event.button !== 0) return
        event.preventDefault()
        if (cleanupRef.current) cleanupRef.current()
        const target = event.currentTarget
        const pointerId = event.pointerId
        const startX = event.clientX
        const startY = event.clientY
        const base = rectRef.current
        try { target.setPointerCapture(pointerId) } catch { /* overlay still handles the drag */ }
        setGesture(kind)
        let finished = false
        const move = moveEvent => {
          if (finished) return
          update(base, moveEvent.clientX - startX, moveEvent.clientY - startY)
        }
        const detach = () => {
          if (finished) return
          finished = true
          window.removeEventListener('pointermove', move)
          window.removeEventListener('pointerup', onRelease)
          window.removeEventListener('pointercancel', onRelease)
          window.removeEventListener('blur', onRelease)
          target.removeEventListener('lostpointercapture', onRelease)
          try {
            if (target.hasPointerCapture(pointerId)) target.releasePointerCapture(pointerId)
          } catch { /* target already detached */ }
          if (cleanupRef.current === detach) cleanupRef.current = null
        }
        const onRelease = () => {
          if (finished) return
          detach()
          setGesture(null)
        }
        cleanupRef.current = detach
        window.addEventListener('pointermove', move)
        window.addEventListener('pointerup', onRelease)
        window.addEventListener('pointercancel', onRelease)
        window.addEventListener('blur', onRelease)
        target.addEventListener('lostpointercapture', onRelease)
      }

      const dragHeader = event => {
        if (event.button !== 0 || event.target.closest('button')) return
        beginGesture(event, 'move', (base, dx, dy) => {
          setRect(clampChatRect({ ...base, x: base.x + dx, y: base.y + dy }))
        })
      }

      const resize = event => {
        if (event.button !== 0) return
        event.stopPropagation()
        beginGesture(event, 'resize', (base, dx, dy) => {
          setRect(clampChatRect({ ...base, w: base.w + dx, h: base.h + dy }))
        })
      }

      return { gesture, dragHeader, resize }
    }

    function FloatingChatHeader({ t, contentCollapsed, onDragStart, onToggleCollapse, onMinimize }) {
      const collapseLabel = contentCollapsed ? t('chat.showContent') : t('chat.hideContent')
      return h('div', { className: 'bs-float-header', onPointerDown: onDragStart, title: t('chat.drag') },
        h('div', { className: 'bs-float-identity' },
          h('span', { className: 'bs-float-mark', 'aria-hidden': true }, h(Icon, { name: 'chat', size: 14 })),
          h('span', { className: 'bs-float-title' }, t('chat.title')),
        ),
        h('div', { className: 'bs-float-actions' },
          h('button', {
            type: 'button', className: 'bs-icon-btn bs-collapse-btn',
            'data-collapsed': contentCollapsed ? 'true' : undefined,
            title: collapseLabel, 'aria-label': collapseLabel,
            'aria-expanded': !contentCollapsed,
            onClick: onToggleCollapse,
          }, h(Icon, { name: 'chevron', size: 15 })),
          h('button', {
            type: 'button', className: 'bs-icon-btn', title: t('chat.minimize'),
            'aria-label': t('chat.minimize'), onClick: onMinimize,
          }, h(Icon, { name: 'minus', size: 14 })),
        ),
      )
    }

    function FloatingChat({ t, observeInput }) {
      const {
        rect, setRect, minimized, setMinimized, contentCollapsed, setContentCollapsed,
      } = usePersistentFloatingChatState()
      const composerHeight = useComposerSeatHeight(minimized)
      const collapsedBodyHeight = Math.max(120, composerHeight || 0)
      const panelHeight = contentCollapsed ? Math.min(rect.h, CHAT_HEADER_HEIGHT + collapsedBodyHeight) : rect.h
      const panelTop = contentCollapsed ? rect.y + rect.h - panelHeight : rect.y
      const { gesture, dragHeader, resize } = useFloatingChatGestures(rect, setRect)

      useFloatingChatLayout({ minimized, contentCollapsed, gesture, rect, panelTop, panelHeight })
      useAutoExpandOnSubmit({ minimized, observeInput, setContentCollapsed })

      if (minimized) {
        return ReactDOM.createPortal(
          h('button', {
            type: 'button', className: 'bs-chat-fab',
            title: t('chat.restore'), 'aria-label': t('chat.restore'),
            onClick: () => { setMinimized(false) },
          }, h(Icon, { name: 'chat', size: 18 })),
          document.body,
        )
      }

      const style = {
        left: rect.x + 'px',
        top: panelTop + 'px',
        width: rect.w + 'px',
        height: panelHeight + 'px',
      }

      const chrome = h('div', {
        className: 'bs-float-chrome', style, role: 'dialog', 'aria-label': t('chat.title'),
      },
        h(FloatingChatHeader, {
          t, contentCollapsed,
          onDragStart: dragHeader,
          onToggleCollapse: () => { setContentCollapsed(value => !value) },
          onMinimize: () => { setMinimized(true) },
        }),
        contentCollapsed ? null : h('div', { className: 'bs-resize', onPointerDown: resize, title: t('chat.resize'), 'aria-label': t('chat.resize') }),
      )
      return h(React.Fragment, null,
        ReactDOM.createPortal(h('div', { className: 'bs-float-glass', style, 'aria-hidden': true }), document.body),
        ReactDOM.createPortal(chrome, document.body),
        gesture ? ReactDOM.createPortal(h('div', {
          className: 'bs-drag-shield', 'data-gesture': gesture, 'aria-hidden': true,
          onContextMenu: event => { event.preventDefault() },
        }), document.body) : null,
      )
    }

    return {
      inject: ['slots', 'locale', 'sidebarRight', 'sidebarRightTabs', 'sessions', 'conversation', 'inputTriggers', 'uiConversation'],
      apply(ctx) {
        const t = ctx.locale.bind(NS)
        ctx.effect(() => ctx.locale.register(NS, { zh, en }), 'browser-studio: copy')
        hydrateAnnotationRegistry()

        ctx.effect(() => {
          const style = document.createElement('style')
          style.id = 'dsh-browser-studio-global-style'
          style.textContent = GLOBAL_CSS_TEXT + '\n' + CSS_TEXT
          document.head.appendChild(style)
          return () => { try { style.remove() } catch { /* detached */ } }
        }, 'browser-studio: injected styles')

        function sessionInput(sessionId) {
          const scope = ctx.sessions.scope(sessionId)
          if (!scope) return undefined
          try { return ctx.conversation.input.for(scope) } catch { return undefined }
        }

        function referenceFor(annotation) {
          return {
            source: BS_SOURCE,
            ref: annotation.id,
            label: annotationDisplayLabel(annotation, t),
            clipboardText: BS_CLIPBOARD,
          }
        }

        function attachAnnotationRefs(sessionId, ids) {
          const input = sessionInput(sessionId)
          if (!input) return false
          const state = input.state.getSnapshot()
          const existing = new Set(state.occurrences
            .filter(occurrence => occurrence.source === BS_SOURCE)
            .map(occurrence => occurrence.ref))
          const inserts = []
          for (const id of ids || []) {
            if (existing.has(id)) continue
            const annotation = getAnnotation(id)
            if (!annotation) continue
            inserts.push(referenceFor(annotation))
            existing.add(id)
          }
          if (inserts.length === 0) return true
          return input.addReferences(inserts)
        }

        function observeSessionInput(sessionId, listener) {
          const input = sessionInput(sessionId)
          if (!input) return () => {}
          let phase = input.state.getSnapshot().phase
          let active = true
          const unsubscribe = input.state.subscribe(() => {
            if (!active) return
            const next = input.state.getSnapshot().phase
            if (next === phase) return
            const previous = phase
            phase = next
            try { listener(next, previous) } catch { /* listener disposed */ }
          })
          return () => {
            active = false
            try { unsubscribe() } catch { /* already released */ }
          }
        }

        function removeReferenceChips(sessionId, ids) {
          const input = sessionInput(sessionId)
          if (!input) return false
          const state = input.state.getSnapshot()
          if (state.phase !== 'plain') return false
          const remove = new Set(ids || [])
          const occurrences = [...state.occurrences].sort((a, b) => a.offset - b.offset)
          const targets = occurrences.filter(occurrence => occurrence.source === BS_SOURCE && remove.has(occurrence.ref))
          if (targets.length === 0) return true
          const keep = occurrences.filter(occurrence => !targets.includes(occurrence))
          let text = state.draft
          for (const occurrence of [...occurrences].sort((a, b) => b.offset - a.offset)) {
            text = text.slice(0, occurrence.offset) + text.slice(occurrence.offset + occurrence.length)
          }
          input.setDraft(text)
          if (keep.length > 0) {
            const restored = input.addReferences(keep.map(occurrence => ({
              source: occurrence.source,
              ref: occurrence.ref,
              label: occurrence.label,
              ...(occurrence.appearance === undefined ? {} : { appearance: occurrence.appearance }),
              clipboardText: occurrence.clipboardText,
            })))
            if (!restored) return false
          }
          return true
        }

        function detachAnnotations(sessionId, ids) {
          const removed = removeReferenceChips(sessionId, ids)
          removeAnnotationsGlobally(ids)
          return removed
        }

        ctx.effect(() => ctx.inputTriggers.registerSource({
          trigger: '@',
          name: BS_SOURCE,
          order: 1000,
          showGroupTitle: false,
          async candidates() { return [] },
          onPick() { return undefined },
          codec: {
            clipboardText() { return BS_CLIPBOARD },
            serialize(ref) { return Promise.resolve(serializeAnnotationRef(ref)) },
          },
        }), 'browser-studio: annotation reference source')

        ctx.effect(() => ctx.uiConversation.userText.register(annotationUserTextRule), 'browser-studio: annotation user text rule')

        ctx.effect(() => ctx.slots.inject('conversation.user.text.node', () => ctx.slots.register({
          name: 'conversation.user.text.node',
          key: BS_NODE_ID,
          priority: 100,
          locale: NS,
        }, SentAnnotationChip)), 'browser-studio: sent annotation chip')

        ctx.effect(() => ctx.slots.inject('conversation.input.reference.icon', () => ctx.slots.register({
          name: 'conversation.input.reference.icon',
          key: BS_SOURCE,
          priority: 100,
          locale: NS,
          inject: sessionId => ({
            deleteAnnotation: id => { detachAnnotations(sessionId, [id]) },
            focusAnnotation: id => {
              try {
                window.dispatchEvent(new CustomEvent('dsh-browser-studio:focus-annotation', { detail: { id } }))
              } catch { /* runtime lacks CustomEvent */ }
            },
          }),
        }, AnnotationChip)), 'browser-studio: composer annotation chip')

        ctx.effect(() => ctx.sidebarRightTabs.register({
          id: ID,
          kind: 'browser',
          multiple: true,
          priority: 'extension',
          keepMounted: true,
          title: () => t('browser.title'),
          guide: [{
            id: 'new',
            commandId: 'browser.new',
            order: 30,
            title: () => t('browser.guideTitle'),
            description: () => t('browser.guideDescription'),
            icon: BrowserGuideIcon,
          }],
        }), 'browser-studio: browser tab type')
        ctx.effect(() => ctx.slots.inject('sidebar.right.pane.tab', () => ctx.slots.register({
          name: 'sidebar.right.pane.tab',
          key: ID,
          locale: NS,
          inject: sessionId => ({
            attachAnnotations: ids => attachAnnotationRefs(sessionId, ids),
            detachAnnotations: ids => detachAnnotations(sessionId, ids),
            observeInput: listener => observeSessionInput(sessionId, listener),
          }),
        }, BrowserStudioBody)), 'browser-studio: browser tab body')
      },
    }
  },
})
