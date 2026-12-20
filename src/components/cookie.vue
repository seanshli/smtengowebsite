<template>
  <!-- A thin bar along the bottom edge (critique F1, 2026-12-20): the corner card sat on the
       管理室 desk and the chat button on every first visit. Refusing stays as easy as accepting. -->
  <div class="cookie-container" v-if="isShowCookie" role="region" :aria-label="$t('cookie.title')">
    <div class="cookie-text">
      <span class="title">{{ $t('cookie.title') }}</span>
      <span class="content" :class="{ 'is-see-all': isSeeMore }">{{ $t('cookie.content') }}</span>
      <button v-if="!isSeeMore" type="button" class="see-more" @click="seeMore">{{ $t('cookie.seeMore') }}</button>
    </div>
    <div class="btn-container">
      <button type="button" class="btn accept" @click="closeCookie">{{ $t('cookie.accpet') }}</button>
      <button type="button" class="btn check" @click="rejectCookie">{{ $t('cookie.reject') }}</button>
    </div>
  </div>
</template>

<script lang="ts">
import { defineComponent, ref } from 'vue'
import { getConsent, setConsent } from '@/utils/consent'

export default defineComponent({
  name: 'CookieBanner',
  setup() {
    // Only ask visitors who have not answered yet.
    const isShowCookie = ref(getConsent() === null)
    const isSeeMore = ref(false)

    const closeCookie = () => {
      isShowCookie.value = false
      setConsent('granted')
    }

    const rejectCookie = () => {
      isShowCookie.value = false
      setConsent('denied')
    }

    const seeMore = () => {
      isSeeMore.value = true
    }

    return {
      isShowCookie,
      closeCookie,
      rejectCookie,
      seeMore,
      isSeeMore
    }
  }
})
</script>
