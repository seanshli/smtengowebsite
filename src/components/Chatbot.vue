<template>
  <div class="chatbot-container" :class="{ open: isOpen }">
    <div class="chatbot-bubble" @click="toggleChat">
      <img src="/assets/logo.svg" alt="Chat" v-if="!isOpen" />
      <span v-else>✕</span>
    </div>

    <div class="chat-window" v-if="isOpen">
      <div class="chat-header">
        <div class="chat-header-content">
          <div class="chat-header-icon">
            <img src="/assets/logo.svg" alt="enGo" />
          </div>
          <div>
            <h3>{{ $t('chatbotTitle') }}</h3>
            <span class="chat-header-status">{{ $t('chatbot.online') }}</span>
          </div>
        </div>
      </div>
      <div class="chat-body" ref="chatBody">
        <div v-for="(msg, index) in messages" :key="index" :class="['message', msg.role]">
          <div v-if="msg.type === 'video'" class="video-container">
            <div class="text mb-2" v-html="formatMessage(msg.text)"></div>
            <iframe :src="msg.mediaUrl" frameborder="0" allowfullscreen></iframe>
          </div>
          <div v-else-if="msg.type === 'catalog'" class="catalog-card">
            <img :src="getImageUrl(msg.data.image)" class="product-img" :alt="msg.data.name || 'Product image'" />
            <h3>{{ msg.data.name }}</h3>
            <p class="description">{{ msg.data.description[locale] || msg.data.description.zh || msg.data.description }}</p>
            <div class="specs-table">
              <div v-for="(val, key) in msg.data.specs" :key="key" class="spec-row">
                <span class="spec-key">{{ key }}</span>
                <span class="spec-val">{{ val }}</span>
              </div>
            </div>
            <img v-if="msg.data.spec_image" :src="getImageUrl(msg.data.spec_image)" class="spec-img" :alt="(msg.data.name || 'Product') + ' specifications'" />
          </div>
          <div v-if="msg.type === 'handover'" class="handover-container">
            <div class="text mb-2" v-html="formatMessage(msg.text)"></div>
            <button @click="jumpToLine" class="line-handoff-btn">
              <img src="/images/link_Line.png" alt="LINE" />
              {{ $t('chatbot.line_handoff') }}
            </button>
          </div>
          <div v-else class="text" v-html="formatMessage(msg.text)"></div>
        </div>
        <div v-if="isTyping" class="message assistant">
          <div class="text typing-indicator">
            <span></span><span></span><span></span>
          </div>
        </div>
      </div>
      <div class="chat-footer">
        <div class="chat-input-area">
          <input
            v-model="userQuery"
            @keyup.enter="handleSearch"
            :placeholder="$t('chatbot.inputPlaceholder')"
            class="chat-input"
          />
          <button @click="handleSearch" class="send-btn">
            <i class="icon-send">➤</i>
          </button>
        </div>
        <div class="quick-replies" v-if="messages.length < 3">
          <!-- On a solution page, that area's own questions come first (they answer from its KB entry). -->
          <button v-for="q in areaQuestions" :key="q.id" class="quick-area" @click="sendAreaQuestion(q)">
            {{ lt(q.q) }}
          </button>
          <button v-for="key in quickReplyKeys" :key="key" @click="sendQuickReply(key)">
            {{ $t(key) }}
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref, nextTick, onMounted } from 'vue'
import { useRoute } from 'vue-router'
import solutionsData from '@/data/solutions.json'
import { useLocaleText } from '@/composables/useLocaleText'
import { useAnalytics } from '@/utils/analytics'
import { useI18n } from 'vue-i18n'
// knowledge_base.json is ~285 KB: load it when the chat is first opened (or a question is sent),
// not with every page. Keeps it out of the entry bundle.
let knowledgeBase: any = null
let kbLoading: Promise<any> | null = null
const loadKb = () => (kbLoading ??= import('@/data/knowledge_base.json').then((m) => (knowledgeBase = m.default)))
import { videoTitle } from '@/utils/videoTitle'
import { normalizeQuery, expandQuery, rankKnowledge, prefersShopKnowledge, resolveQuestion } from '@/utils/chatbotMatch'
import { askShopKnowledge } from '../../lib/shop-knowledge'

const isOpen = ref(false)
const userQuery = ref('')
const chatBody = ref<HTMLElement | null>(null)
const isTyping = ref(false)
const { trackEvent } = useAnalytics()

const { t, locale } = useI18n()
const { lt } = useLocaleText()
const route = useRoute()

// /solutions/<id> (any locale prefix): offer that area's prospect questions as one-tap asks.
const areaQuestions = computed(() => {
  const m = /\/solutions\/([a-z]+)/.exec(route.path || '')
  if (!m) return []
  return ((solutionsData as any).qa.items as any[]).filter((q) => q.area === m[1]).slice(0, 3)
})
// A prospect question, asked word for word or close to it in any language, gets its
// fact-checked Q&A answer; the same rule the LINE bot uses (resolveQuestion).
const qaAnswerFor = (raw: string): { id: string, text: string } | null => {
  const r = resolveQuestion(knowledgeBase as any, (solutionsData as any).qa.items, raw)
  if (r.kind !== 'qa') return null
  const item = r.item
  const sol = ((solutionsData as any).solutions as any[]).find((x) => x.id === item.area)
  const link = sol ? `\n\n🔗 [${lt(sol.area)}${sol.product ? ' · ' + sol.product : ''}](/solutions/${sol.id})` : ''
  return { id: item.id, text: lt(item.a) + link }
}
const sendAreaQuestion = (q: any) => {
  trackEvent('chatbot_area_question', { id: q.id, area: q.area })
  userQuery.value = lt(q.q)
  handleSearch()
}

const messages = ref<Array<{
  role: string,
  text: string,
  type?: 'text' | 'video' | 'catalog' | 'handover',
  mediaUrl?: string,
  data?: any
}>>([])

// Initialize welcome message
const initWelcome = () => {
  messages.value = [
    { role: 'assistant', text: t('chatbot.welcome') }
  ]
}

onMounted(() => {
  initWelcome()
})

// Watch for language changes to update welcome message and other UI elements
import { watch } from 'vue'
watch(locale, () => {
  // If we only have the welcome message, refresh it
  if (messages.value.length === 1 && messages.value[0].role === 'assistant') {
    messages.value[0].text = t('chatbot.welcome')
  }
})

// Quick questions: what KB-001 says customers actually ask (what enGo is, the app,
// devices, voice, offline), then the water line, tutorials, showroom, contact, pricing.
const quickReplyKeys = [
  'chatbot.replies.product',
  'chatbot.replies.app',
  'chatbot.replies.devices',
  'chatbot.replies.voice',
  'chatbot.replies.offline',
  'chatbot.replies.water',
  'chatbot.replies.tutorial',
  'chatbot.replies.showroom',
  'chatbot.replies.contact',
  'chatbot.replies.pricing'
]

const jumpToLine = () => {
  trackEvent('chatbot_line_handoff')
  window.open('https://lin.ee/THIUSjW')
}

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// This renders through v-html and the user's own typed question is echoed back
// as a message — so escape first, then apply the markdown-ish formatting to the
// escaped text. Link targets are restricted to http(s) and site-relative paths
// so a crafted [x](javascript:...) can't become an executable href.
const formatMessage = (text: string) => {
  if (!text) return ''
  return escapeHtml(text)
    .replace(/\n/g, '<br/>')
    .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (whole: string, label: string, href: string) =>
      /^(https?:\/\/|\/)/.test(href)
        ? `<a href="${href}" target="_blank" rel="noopener noreferrer" style="color: #b8431f; font-weight: bold; text-decoration: underline;">${label}</a>`
        : whole
    )
}

const logQuery = async (keyword: string, matchFound: boolean) => {
  try {
    await fetch('/api/chatbot-query', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        keyword,
        locale: locale.value,
        matchFound
      })
    })
  } catch (err) {
    console.error('Failed to log chatbot query:', err)
  }
}

const toggleChat = () => {
  isOpen.value = !isOpen.value
  if (isOpen.value) {
    loadKb()
    trackEvent('chatbot_open')
    scrollToBottom()
  }
}

const scrollToBottom = async () => {
  await nextTick()
  if (chatBody.value) {
    chatBody.value.scrollTop = chatBody.value.scrollHeight
  }
}

const handleSearch = async () => {
  if (!userQuery.value.trim()) return

  const rawQuery = userQuery.value
  const normalized = normalizeQuery(rawQuery)
  const query = expandQuery(normalized)

  messages.value.push({ role: 'user', text: rawQuery })
  trackEvent('chatbot_search', { query: rawQuery })

  const currentQuery = rawQuery
  userQuery.value = ''

  // Show typing indicator
  isTyping.value = true
  scrollToBottom()
  await loadKb()

  // A prospect question asked word for word (a tapped area question, or typed in any
  // language) gets its fact-checked Q&A answer; the keyword matcher misroutes several of them.
  const qaHit = qaAnswerFor(rawQuery)
  if (qaHit) {
    setTimeout(() => {
      isTyping.value = false
      messages.value.push({ role: 'assistant', text: qaHit.text })
      // Same two rows the matcher path logs: what was asked, then which entry answered.
      logQuery(normalized, true)
      logQuery('kb:' + qaHit.id, true)
      scrollToBottom()
    }, 500)
    return
  }

  setTimeout(() => {
    isTyping.value = false

    // Score every item across every category — gather the top-K so we can
    // optionally render more than one when a user asks a compound question
    // like "營業時間跟地址".
    const scored = rankKnowledge(knowledgeBase as any, query)

    const bestMatch: any = scored.length > 0
      ? { ...scored[0].item, type: scored[0].cat }
      : null

    // Compound-intent: if the 2nd match is from a *different* entry id and
    // scores within ~40% of the top, and both are text-answer types, stitch
    // their answers together. Keeps lookups useful for "hours + address" etc.
    let secondMatch: any = null
    if (
      scored.length > 1 &&
      scored[1].item.id !== scored[0].item.id &&
      scored[1].score >= scored[0].score * 0.6 &&
      scored[0].item.answer &&
      scored[1].item.answer
    ) {
      secondMatch = { ...scored[1].item, type: scored[1].cat }
    }

    // Shop detail questions (退款、缺貨、刷卡驗證、到貨通知…) ask Shop's KB first
    // even when the local shop-platform entry matched; that local text answer
    // is shown meanwhile and stays if Shop has nothing (see prefersShopKnowledge).
    const shopFirst = (!bestMatch || !!bestMatch.answer) &&
      prefersShopKnowledge(query, bestMatch?.id ?? null)

    let response = ''
    if (bestMatch && !shopFirst) {
      if (bestMatch.type === 'youtube') {
        const videoId = bestMatch.url.split('v=')[1] || bestMatch.url.split('/').pop()
        const embedUrl = `https://www.youtube.com/embed/${videoId}`
        response = `${t('chatbot.found_video')} ${videoTitle(bestMatch, locale.value)}\n`
        messages.value.push({
          role: 'assistant',
          text: response,
          type: 'video',
          mediaUrl: embedUrl
        })
      } else if (bestMatch.type === 'catalog') {
        // Detailed catalog product
        messages.value.push({
          role: 'assistant',
          text: '',
          type: 'catalog',
          data: bestMatch
        })
      } else if (bestMatch.type === 'products') {
        const specsLabel = t('chatbot.specs')
        const featuresLabel = t('chatbot.features')
        const name = bestMatch.name[locale.value] || bestMatch.name.zh || bestMatch.name
        const specs = bestMatch.specs[locale.value] || bestMatch.specs.zh || bestMatch.specs
        const features = bestMatch.features[locale.value] || bestMatch.features.zh || bestMatch.features

        response = `**${name}**\n\n${specsLabel}: ${specs}\n${featuresLabel}: ${features}`
        if (bestMatch.link) {
          const fullLink = bestMatch.link.startsWith('http')
            ? bestMatch.link
            : `${window.location.origin}${bestMatch.link}`
          response += `\n\n${t('chatbot.found_info')}\n${fullLink}`
        }
        messages.value.push({ role: 'assistant', text: response })
      } else if (bestMatch.answer) {
        const lang = locale.value as string
        response = bestMatch.answer[lang] || bestMatch.answer.zh || bestMatch.answer
        // Compound intent: append the second answer so "hours and address"
        // returns both in one message.
        if (secondMatch && secondMatch.answer) {
          const second = secondMatch.answer[lang] || secondMatch.answer.zh || secondMatch.answer
          response += '\n\n---\n\n' + second
        }
        messages.value.push({ role: 'assistant', text: response })
      } else if (bestMatch.link) {
        response = t('chatbot.found_info')
        const fullLink = bestMatch.link.startsWith('http')
          ? bestMatch.link
          : `${window.location.origin}${bestMatch.link}`
        response += `\n${fullLink}`
        messages.value.push({ role: 'assistant', text: response })
      }
    } else {
      // 本地沒命中先問商城：退貨、七日鑑賞期、運費、訂閱、付款的真相在 Shop，
      // 我們這邊一個字都沒有。Shop 的 /api/knowledge/ask 是公開免金鑰、
      // CORS 開放，正是為官網準備的（見 Shop/docs/KNOWLEDGE_API.md），
      // 所以直接從瀏覽器問，不複製內容過來。
      const localText: string | null = bestMatch?.answer
        ? bestMatch.answer[locale.value] || bestMatch.answer.zh || bestMatch.answer
        : null
      const placeholder: { role: string; text: string; type?: string } = localText
        ? { role: 'assistant', text: localText }
        : { role: 'assistant', text: t('chatbot.no_match'), type: 'handover' }
      messages.value.push(placeholder as any)
      const keepLocal = () => { if (localText && bestMatch?.id) logQuery('kb:' + String(bestMatch.id), true) }
      askShopKnowledge(currentQuery, { locale: locale.value })
        .then((shop) => {
          if (!shop) return keepLocal()
          placeholder.text = shop.text
          placeholder.type = undefined as any
          logQuery('shop:' + shop.slugs.join(','), true)
          scrollToBottom()
        })
        .catch(() => { keepLocal() /* 問不到就維持原本的回覆，不影響對話 */ })
      response = placeholder.text
    }

    logQuery(currentQuery, !!bestMatch)
    // Second row per answered question: which entry answered. Ridden into the same
    // table behind the kb: prefix (see lib/analytics-events.ts) so the admin report
    // can rank what visitors actually ask about, not just what they typed.
    if (bestMatch?.id && !shopFirst) logQuery('kb:' + String(bestMatch.id), true)
    scrollToBottom()
  }, 800)
}

const sendQuickReply = (key: string) => {
  const userText = t(key)
  userQuery.value = userText
  handleSearch()
}

const getImageUrl = (name: string) => {
  if (!name) return ''
  // Images are in public/images, so they are served from /images/
  return `/images/${name}`
}
</script>

<style scoped lang="scss">
@import '../css/utils/variables';

.chatbot-container {
  position: fixed;
  // Sits clear of the home indicator; the 示意圖 chips live bottom-left, so the button never covers a label.
  bottom: calc(24px + env(safe-area-inset-bottom, 0px));
  right: 24px;
  z-index: 9999;

  .chatbot-bubble {
    width: 56px;
    height: 56px;
    background: $brand-orange-text;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: transform 0.2s ease;
    img { width: 35px; height: 35px; filter: brightness(0) invert(1); }
    span { color: white; font-size: 24px; font-weight: bold; }
    &:hover { transform: scale(1.08); }
    &:active { transform: scale(0.95); }
  }

  .chat-window {
    position: absolute;
    bottom: 72px;
    right: 0;
    width: 360px;
    height: 520px;
    background: white;
    border-radius: 18px;
    border: 1px solid $hairline;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    animation: chatSlideUp 0.4s cubic-bezier(0.22, 1, 0.36, 1);
  }

  .chat-header {
    background: $brand-orange-text;
    padding: 16px 20px;
    color: white;
    position: relative;
    overflow: hidden;

    .chat-header-content {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .chat-header-icon {
      width: 38px;
      height: 38px;
      background: rgba(255,255,255,0.2);
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      img { width: 24px; height: 24px; filter: brightness(0) invert(1); }
    }

    h3 { margin: 0; font-size: 1.1rem; font-weight: 700; letter-spacing: 0.02em; }
    .chat-header-status {
      font-size: .8125rem;
      opacity: 0.85;
      display: flex;
      align-items: center;
      gap: 5px;
      &::before {
        content: '';
        width: 7px;
        height: 7px;
        background: #fff;
        border-radius: 50%;
        display: inline-block;
      }
    }
  }

  .chat-body {
    flex: 1;
    padding: 16px;
    overflow-y: auto;
    background: $parchment;
    scroll-behavior: smooth;

    &::-webkit-scrollbar {
      width: 4px;
    }
    &::-webkit-scrollbar-thumb {
      background: rgba($ink, 0.2);
      border-radius: 4px;
    }

    .message {
      margin-bottom: 14px;
      display: flex;
      animation: msgFadeIn 0.3s ease-out;

      .text {
        padding: 12px 16px;
        border-radius: 18px;
        font-size: 0.9rem;
        max-width: 85%;
        line-height: 1.6;
        white-space: pre-wrap;
        color: $ink;
      }
      &.assistant .text {
        background: #fff;
        color: $ink;
        border-bottom-left-radius: 4px;
        border: 1px solid $hairline;
      }

      .catalog-card {
        background: white;
        border-radius: 16px;
        padding: 14px;
        max-width: 90%;
        border: 1px solid $hairline;

        .product-img {
          width: 100%;
          border-radius: 12px;
          margin-bottom: 10px;
        }

        h3 {
          margin: 0 0 8px 0;
          font-size: 1rem;
          color: $brand-orange-text;
          font-weight: 600;
        }

        .description {
          font-size: 0.85rem;
          margin-bottom: 12px;
          line-height: 1.5;
          color: $ink-80;
        }

        .specs-table {
          background: $parchment;
          border-radius: 10px;
          padding: 10px;
          margin-bottom: 8px;

          .spec-row {
            display: flex;
            justify-content: space-between;
            font-size: .8125rem;
            padding: 5px 0;
            border-bottom: 1px solid $hairline;

            &:last-child { border-bottom: none; }

            .spec-key { color: $ink-80; flex: 1; }
            .spec-val { color: $ink; flex: 2; text-align: right; font-weight: 500; }
          }
        }

        .spec-img {
          width: 100%;
          border-radius: 10px;
          margin-top: 8px;
        }
      }

      &.user {
        justify-content: flex-end;
        .text {
          background: $brand-orange-text;
          color: white;
          border-bottom-right-radius: 4px;
        }
      }

      .handover-container {
        display: flex;
        flex-direction: column;
        align-items: flex-start;
        max-width: 85%;

        .line-handoff-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          background: #06c755;
          color: white;
          border: none;
          padding: 10px 20px;
          border-radius: 24px;
          font-size: 0.85rem;
          font-weight: 600;
          cursor: pointer;
          margin-top: 10px;
          transition: background 0.2s ease, transform 0.15s ease;

          &:hover { background: #05a546; }
          &:active { transform: scale(0.95); }

          img {
            width: 20px;
            height: 20px;
          }
        }
      }

      .typing-indicator {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 14px 20px;
        background: #fff;
        border: 1px solid $hairline;
        border-radius: 18px;
        border-bottom-left-radius: 4px;

        span {
          width: 8px;
          height: 8px;
          background: $brand-orange-text;
          border-radius: 50%;
          opacity: 0.4;
          animation: typingDot 1.4s infinite;

          &:nth-child(2) { animation-delay: 0.2s; }
          &:nth-child(3) { animation-delay: 0.4s; }
        }
      }
    }
  }

  .chat-footer {
    padding: 14px 16px;
    background: white;
    border-top: 1px solid $hairline;

    .chat-input-area {
      display: flex;
      gap: 10px;
      margin-bottom: 12px;

      .chat-input {
        flex: 1;
        padding: 10px 16px;
        border: 1px solid $hairline;
        border-radius: 24px;
        font-size: 0.9rem;
        outline: none;
        color: $ink;
        background: white;
        transition: border-color 0.2s ease;
        &::placeholder { color: $ink-48; }
        &:focus-visible {
          border-color: $brand-orange-text;
          outline: 2px solid $brand-orange-text;
          outline-offset: 0;
        }
      }

      .send-btn {
        background: $brand-orange-text;
        color: white;
        border: none;
        width: 38px;
        height: 38px;
        border-radius: 50%;
        cursor: pointer;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: transform 0.15s ease;
        &:hover { transform: scale(1.08); }
        &:active { transform: scale(0.95); }
      }
    }

    .quick-replies {
      .quick-area { background: rgba(201, 79, 18, .1); font-weight: 600; }
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      button {
        padding: 6px 14px;
        border: 1px solid $brand-orange-text;
        background: transparent;
        color: $brand-orange-text;
        border-radius: 20px;
        font-size: .8125rem;
        font-weight: 500;
        cursor: pointer;
        transition: background 0.2s ease, color 0.2s ease;
        &:hover {
          background: $brand-orange-text;
          color: white;
        }
      }
    }
  }
}

@keyframes chatSlideUp {
  from { transform: translateY(30px); opacity: 0; }
  to { transform: translateY(0); opacity: 1; }
}

@keyframes msgFadeIn {
  from { opacity: 0; transform: translateY(8px); }
  to { opacity: 1; transform: translateY(0); }
}

@keyframes typingDot {
  0%, 60%, 100% { opacity: 0.3; transform: translateY(0); }
  30% { opacity: 1; transform: translateY(-4px); }
}

// Mobile responsive
@media (max-width: 480px) {
  .chatbot-container {
    bottom: calc(12px + env(safe-area-inset-bottom, 0px));
    right: 12px;

    .chat-window {
      width: calc(100vw - 24px);
      height: calc(100vh - 120px);
      bottom: 68px;
      right: 0;
      border-radius: 16px;
    }
  }
}
</style>
