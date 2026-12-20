<template>
  <section class="packages-page">
    <div id="packages-wrapper">
      <!-- 套裝方案 (paper band): left-aligned head on the world grid, then the three package cards -->
      <section id="packages" class="pk-tile pk-white package-section">
        <div class="pk-wrap">
          <header class="pk-head">
            <h1 class="pk-title">{{ $t('product.packages.tag') }}</h1>
            <p class="pk-lead">{{ $t('product.packages.title') }}</p>
          </header>

          <div class="package-grid">
            <div v-for="(pkg, idx) in packages.main_packages" :key="pkg.id" class="package-card scroll-reveal" :class="{ featured: idx === 1 }">
              <div class="p-card-header">
                <h3 class="pkg-name">{{ (pkg.name as any)[locale] || pkg.name['zh'] }}</h3>
                <p class="pkg-usage">{{ (pkg.suggested_usage as any)[locale] || pkg.suggested_usage['zh'] }}</p>
                <div class="pkg-price">{{ typeof pkg.price === 'string' ? pkg.price : ((pkg.price as any)[locale] || (pkg.price as any).zh) }}</div>
              </div>

              <div class="p-card-body">
                <div class="spec-group">
                  <h4>{{ $t('product.packages.functions') }}</h4>
                  <ul>
                    <li v-for="f in ((pkg.functions as any)[locale] || pkg.functions['zh'])" :key="f">{{ f }}</li>
                  </ul>
                </div>

                <div class="spec-group">
                  <h4>{{ $t('product.packages.scenarios') }}</h4>
                  <ul>
                    <li v-for="s in ((pkg.scenarios as any)[locale] || pkg.scenarios['zh'])" :key="s">{{ s }}</li>
                  </ul>
                </div>

                <div class="spec-group">
                  <h4>{{ $t('product.packages.components') }}</h4>
                  <ul>
                    <li v-for="c in ((pkg.components as any)[locale] || pkg.components['zh'])" :key="c">{{ c }}</li>
                  </ul>
                </div>
              </div>

              <div class="p-card-footer">
                <button class="buy-pkg-btn" @click="buyNow">{{ $t('product.purchase.btn') }}</button>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- 可增選套裝方案 (terrazzo band) -->
      <section id="addons" class="pk-tile pk-parchment package-section">
        <div class="pk-wrap">
          <header class="pk-head">
            <h2 class="pk-h2">{{ $t('product.packages.addOns') }}</h2>
          </header>
          <div class="addon-grid">
            <div v-for="pkg in packages.add_on_packages" :key="pkg.id" class="addon-card scroll-reveal">
              <h3 class="addon-name">{{ (pkg.name as any)[locale] || pkg.name['zh'] }}</h3>
              <ul class="addon-specs">
                <li v-for="item in ((pkg.components as any)[locale] || pkg.components['zh'])" :key="item">{{ item }}</li>
              </ul>
              <div class="addon-footer">
                <button class="buy-addon-btn" @click="buyNow">{{ $t('product.purchase.btn') }}</button>
              </div>
            </div>

            <!-- Catalog Menu Trigger -->
            <div class="addon-card other-link" role="button" tabindex="0" @click="openCatalogMenu" @keydown.enter.prevent="openCatalogMenu" @keydown.space.prevent="openCatalogMenu">
              <h3 class="addon-name">{{ $t('product.packages.otherOptions') }}</h3>
              <div class="catalog-icon">
                <img src="/assets/file-badge.svg" alt="" />
              </div>
              <p class="catalog-hint">{{ $t('product.viewDetails') }}</p>
            </div>
          </div>
        </div>
      </section>
    </div>

    <CatalogMenu
      v-if="isCatalogMenuOpen"
      :isOpen="isCatalogMenuOpen"
      @close="closeCatalogMenu"
      @select="selectCatalogProduct"
    />

    <ProductCatalog
      v-if="isCatalogOpen"
      :isOpen="isCatalogOpen"
      :product="selectedCatalogItem"
      @close="closeCatalog"
    />
  </section>
</template>

<script lang="ts">
import { defineComponent, ref, defineAsyncComponent } from 'vue'
import { useRouter } from 'vue-router'
import { useAnalytics } from '@/utils/analytics'
import { useI18n } from 'vue-i18n'
import { useScrollReveal } from '@/composables/useScrollReveal'
import { openShop } from '@/utils/shopUrl'
import packagesData from '@/data/packages.json'

export default defineComponent({
  name: 'PackagesView',
  components: {
    ProductCatalog: defineAsyncComponent(() => import('@/components/ProductCatalog.vue')),
    CatalogMenu: defineAsyncComponent(() => import('@/components/CatalogMenu.vue'))
  },
  setup() {
    const { locale } = useI18n()
    const packages = ref(packagesData)
    const router = useRouter()
    const { trackEvent } = useAnalytics()

    // Initialize scroll reveal animations
    useScrollReveal()

    const buyNow = () => {
      trackEvent('buy_now_click', {
        product_id: '435',
        product_category: 'packages',
        platform: 'h5_smtengo',
        locale: locale.value
      })
      openShop()
    }

    const isCatalogOpen = ref(false)
    const isCatalogMenuOpen = ref(false)
    const selectedCatalogItem = ref(null)

    const openCatalogMenu = () => {
      isCatalogMenuOpen.value = true
    }

    const closeCatalogMenu = () => {
      isCatalogMenuOpen.value = false
    }

    const selectCatalogProduct = (item: any) => {
      selectedCatalogItem.value = item
      isCatalogMenuOpen.value = false
      setTimeout(() => {
        isCatalogOpen.value = true
      }, 100)
    }

    const closeCatalog = () => {
      isCatalogOpen.value = false
      selectedCatalogItem.value = null
    }

    return {
      buyNow,
      packages,
      locale,
      isCatalogOpen,
      isCatalogMenuOpen,
      selectedCatalogItem,
      openCatalogMenu,
      closeCatalogMenu,
      selectCatalogProduct,
      closeCatalog
    }
  }
})
</script>

<style scoped lang="scss">
@import '../css/utils/world';

// Building world (DESIGN.md): terrazzo paper, left-aligned on the world grid, white panels with a hairline
// edge, one filled action per card. Package states and prices are content; nothing here changes them.
.packages-page { background: $w-paper; color: $w-ink; }
.packages-page a:focus-visible, .packages-page button:focus-visible, .packages-page [role='button']:focus-visible { @include w-focus; }

.pk-wrap { max-width: calc(var(--w-max) + 2 * var(--w-gutter)); margin: 0 auto; padding-inline: var(--w-gutter); }
.pk-tile { padding: clamp(56px, 8vw, 104px) 0; }
.pk-white { background: $w-paper; }
.pk-parchment { background: $w-band; }
// the first band sits under the fixed header
#packages { padding-top: clamp(104px, 11vw, 136px); }

.pk-head { margin-bottom: clamp(32px, 4.5vw, 56px); max-width: 44em; }
.pk-title { margin: 0; color: $w-ink; font-size: var(--fs-h1); font-weight: 600; line-height: 1.16; letter-spacing: -.02em; text-wrap: balance; }
.pk-h2 { margin: 0; color: $w-ink; font-size: var(--fs-h2); font-weight: 600; line-height: 1.2; letter-spacing: -.02em; }
.pk-lead { margin: 16px 0 0; max-width: 40em; color: $w-muted; font-size: clamp(1rem, 1.25vw, 1.15rem); line-height: 1.75; }

// check and plus marks drawn in CSS (no text glyphs)
@mixin w-check($color) {
  content: ''; position: absolute; left: 2px; top: .5em; width: 11px; height: 6px;
  border-left: 2px solid $color; border-bottom: 2px solid $color; transform: rotate(-45deg);
}
@mixin w-plus($color) {
  content: ''; position: absolute; left: 1px; top: .55em; width: 11px; height: 11px;
  background: linear-gradient($color, $color) center / 11px 2px no-repeat, linear-gradient($color, $color) center / 2px 11px no-repeat;
}

.package-section {
  .package-grid {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 300px), 1fr)); gap: 20px; align-items: stretch;
  }

  .package-card {
    display: flex; flex-direction: column; height: 100%; padding: clamp(24px, 2.6vw, 32px);
    background: $w-white; border: 1px solid $w-edge; border-radius: 16px; color: $w-ink;
    // the middle package is the one most homes choose: a heavier grille-green edge, no badge
    &.featured { border: 2px solid $w-green; padding: calc(clamp(24px, 2.6vw, 32px) - 1px); }
    @media (max-width: 480px) { padding: 24px 20px; &.featured { padding: 23px 19px; } }

    .p-card-header {
      padding-bottom: 20px; margin-bottom: 20px; border-bottom: 1px solid $w-rule;
      .pkg-name { margin: 0 0 6px; color: $w-ink; font-size: var(--fs-h3); font-weight: 600; line-height: 1.25; letter-spacing: -.02em; }
      .pkg-usage { margin: 0 0 18px; color: $w-muted; font-size: 1rem; line-height: 1.6; }
      .pkg-price { color: $w-ink; font-size: clamp(1.75rem, 2.4vw, 2.25rem); font-weight: 600; line-height: 1.1; letter-spacing: -.02em; font-variant-numeric: tabular-nums; }
    }

    .p-card-body {
      flex: 1;
      .spec-group {
        & + .spec-group { margin-top: 22px; }
        h4 { margin: 0 0 8px; color: $w-ink; font-size: 1rem; font-weight: 700; }
        ul {
          list-style: none; padding: 0; margin: 0;
          li {
            position: relative; padding: 5px 0 5px 24px; color: $w-ink; font-size: 1rem; line-height: 1.6;
            &::before { @include w-check($w-green); }
          }
        }
      }
    }

    .p-card-footer {
      margin-top: 28px;
      .buy-pkg-btn {
        width: 100%; min-height: 48px; padding: 0 22px; border-radius: 999px; border: 0; cursor: pointer;
        background: $w-action; color: #fff; font: inherit; font-weight: 700;
        transition: background .2s ease;
        &:hover { background: $w-action-hover; }
      }
    }
  }

  .addon-grid {
    display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 280px), 1fr)); gap: 20px;

    .addon-card {
      display: flex; flex-direction: column; padding: clamp(22px, 2.4vw, 28px); background: $w-white; border: 1px solid $w-edge; border-radius: 16px; color: $w-ink;

      // the catalogue entry reads as a link panel, not a fourth product
      &.other-link {
        cursor: pointer; justify-content: center; align-items: flex-start; background: transparent; border-style: dashed; border-color: rgba($w-ink, .32);
        transition: background .2s ease;
        &:hover { background: rgba($w-white, .6); .catalog-hint { text-decoration-thickness: 2px; } }
        .catalog-icon { width: 36px; margin: 6px 0 14px; img { width: 100%; filter: brightness(0) saturate(0); opacity: .7; } }
        .catalog-hint { margin: 0; color: $w-action-hover; font-weight: 700; text-decoration: underline; text-underline-offset: 4px; }
      }

      .addon-name { margin: 0 0 14px; color: $w-ink; font-size: 1.2rem; font-weight: 600; line-height: 1.3; letter-spacing: -.01em; }

      .addon-specs {
        list-style: none; padding: 0; margin: 0; flex: 1;
        li {
          position: relative; padding: 5px 0 5px 24px; color: $w-ink; font-size: 1rem; line-height: 1.6;
          &::before { @include w-plus($w-green); }
        }
      }

      .addon-footer {
        margin-top: 22px;
        .buy-addon-btn {
          width: 100%; min-height: 48px; padding: 0 22px; border-radius: 999px; cursor: pointer;
          border: 1.5px solid $w-green; background: transparent; color: $w-green; font: inherit; font-weight: 700;
          transition: background .2s ease, color .2s ease;
          &:hover { background: $w-green; color: $w-paper; }
        }
      }
    }
  }
}

@media (prefers-reduced-motion: reduce) {
  .buy-pkg-btn, .buy-addon-btn, .addon-card { transition: none; }
}
</style>
