<script lang="ts">
  import { onMount } from 'svelte';
  import { MoonIcon, SunIcon } from 'phosphor-svelte';
  import { readThemePreference, resolveThemePreference, saveThemePreference, type ThemeMode } from '../../utils/themePreference.js';
  let { lightOnDark = false }: { lightOnDark?: boolean } = $props();
  let mode = $state<ThemeMode>('light');
  let dark = $state(false);
  let ready = $state(false);

  onMount(() => {
    try {
      mode = readThemePreference(localStorage) ?? 'light';
    } catch {
      mode = 'light';
    }
    applyTheme();
    ready = true;
    const colorPreference = window.matchMedia('(prefers-color-scheme: dark)');
    const handleSystemThemeChange = () => {
      if (mode === 'system') applyTheme();
    };
    colorPreference.addEventListener('change', handleSystemThemeChange);
    return () => colorPreference.removeEventListener('change', handleSystemThemeChange);
  });

  function applyTheme() {
    const resolved = resolveThemePreference(mode, window.matchMedia('(prefers-color-scheme: dark)').matches);
    dark = resolved === 'dark';
    document.documentElement.dataset.theme = resolved;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#080F1C' : '#F8FAFC');
    try {
      saveThemePreference(localStorage, mode);
    } catch {
      // Theme still applies for this session when browser storage is unavailable.
    }
  }

  function toggleTheme() {
    mode = mode === 'light' ? 'dark' : mode === 'dark' ? 'system' : 'light';
    applyTheme();
  }
</script>

<button
  class:light-on-dark={lightOnDark}
  class="theme-toggle"
  type="button"
  aria-label={`Theme: ${mode}. Current appearance: ${dark ? 'dark' : 'light'}. Activate to change.`}
  title={`Appearance: ${mode}`}
  data-theme-ready={ready}
  onclick={toggleTheme}
>
  {#if dark}
    <MoonIcon size={20} weight="regular" aria-hidden="true" />
  {:else}
    <SunIcon size={20} weight="regular" aria-hidden="true" />
  {/if}
</button>

<style>
  .theme-toggle { display: grid; width: 44px; height: 44px; flex:none; place-items: center; border: 1px solid var(--border-default); border-radius: 8px; color: var(--text-primary); background: var(--background-surface); cursor: pointer; transition: background-color 160ms ease, border-color 160ms ease; }
  .theme-toggle:hover { border-color: var(--action-primary); background: var(--background-subtle); }
  .theme-toggle.light-on-dark { border-color: #ffffff55; color: #fff; background: transparent; }
</style>
