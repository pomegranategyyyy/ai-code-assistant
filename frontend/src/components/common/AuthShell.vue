<template>
  <div class="auth-shell">
    <div class="bg-grid"></div>
    <div class="bg-noise"></div>
    <div class="bg-aurora aurora-top"></div>
    <div class="bg-aurora aurora-bottom"></div>
    <div class="bg-orb orb-left"></div>
    <div class="bg-orb orb-mid"></div>
    <div class="bg-orb orb-right"></div>
    <div class="bg-geo geo-ring"></div>
    <div class="bg-geo geo-diamond"></div>
    <div class="bg-geo geo-stripe"></div>
    <div class="bg-geo geo-micro"></div>

    <section class="auth-panel" role="main" :aria-label="title">
      <header class="auth-header">
        <div class="brand-row">
          <div class="brand-mark" aria-hidden="true"></div>
          <h1 class="brand">AI Code Assistant</h1>
        </div>
        <div class="brand-tagline">Secure Workspace Access</div>
        <h2 class="title">{{ title }}</h2>
        <p class="subtitle">{{ subtitle }}</p>
      </header>

      <div class="alert-slot">
        <slot name="alert"></slot>
      </div>

      <slot></slot>

      <footer class="footer-slot">
        <slot name="footer"></slot>
      </footer>
    </section>
  </div>
</template>

<script setup lang="ts">
defineProps<{
  title: string
  subtitle: string
}>()
</script>

<style scoped>
.auth-shell {
  --auth-primary: #2563eb;
  --auth-primary-hover: #1d4ed8;
  --auth-primary-active: #1e40af;
  --auth-border: #d5dfef;
  --auth-bg: #edf2fb;
  --auth-accent-cyan: #0ea5e9;
  --auth-accent-violet: #6366f1;
  --auth-accent-amber: #f59e0b;
  --auth-accent-rose: #f43f5e;
  --auth-text: #0f172a;
  --auth-muted: #52607a;

  position: relative;
  min-height: 100vh;
  display: grid;
  place-items: center;
  padding: 24px;
  background:
    radial-gradient(circle at 8% 14%, rgba(37, 99, 235, 0.22), transparent 36%),
    radial-gradient(circle at 86% 10%, rgba(14, 165, 233, 0.18), transparent 34%),
    radial-gradient(circle at 88% 86%, rgba(99, 102, 241, 0.14), transparent 40%),
    radial-gradient(circle at 12% 88%, rgba(245, 158, 11, 0.12), transparent 36%),
    linear-gradient(135deg, #f8fbff 0%, #f2f7ff 35%, var(--auth-bg) 100%);
  overflow: hidden;
}

.bg-aurora {
  position: absolute;
  width: 56vw;
  max-width: 780px;
  height: 180px;
  border-radius: 999px;
  filter: blur(48px);
  opacity: 0.36;
  pointer-events: none;
}

.aurora-top {
  top: -60px;
  left: 10%;
  background: linear-gradient(90deg, rgba(37, 99, 235, 0.34), rgba(14, 165, 233, 0.34), rgba(99, 102, 241, 0.28));
}

.aurora-bottom {
  bottom: -70px;
  right: 6%;
  background: linear-gradient(90deg, rgba(99, 102, 241, 0.22), rgba(244, 63, 94, 0.16), rgba(245, 158, 11, 0.2));
}

.bg-grid {
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(rgba(15, 23, 42, 0.045) 1px, transparent 1px),
    linear-gradient(90deg, rgba(15, 23, 42, 0.045) 1px, transparent 1px);
  background-size: 36px 36px;
  opacity: 0.24;
  mask-image: radial-gradient(circle at center, black 52%, transparent 100%);
  pointer-events: none;
}

.bg-noise {
  position: absolute;
  inset: 0;
  background-image: radial-gradient(rgba(15, 23, 42, 0.05) 0.5px, transparent 0.5px);
  background-size: 4px 4px;
  opacity: 0.18;
  pointer-events: none;
}

.bg-orb {
  position: absolute;
  border-radius: 999px;
  filter: blur(72px);
  pointer-events: none;
}

.orb-left {
  width: 300px;
  height: 300px;
  left: -110px;
  top: -90px;
  background: rgba(37, 99, 235, 0.24);
}

.orb-mid {
  width: 220px;
  height: 220px;
  left: 40%;
  top: 18%;
  background: rgba(59, 130, 246, 0.16);
}

.orb-right {
  width: 320px;
  height: 320px;
  right: -120px;
  bottom: -120px;
  background: rgba(29, 78, 216, 0.22);
}

.bg-geo {
  position: absolute;
  pointer-events: none;
}

.geo-ring {
  width: 168px;
  height: 168px;
  top: 72px;
  right: 10%;
  border-radius: 999px;
  border: 1px solid rgba(37, 99, 235, 0.24);
  box-shadow:
    inset 0 0 0 14px rgba(255, 255, 255, 0.34),
    inset 0 0 0 40px rgba(59, 130, 246, 0.08);
  transform: rotate(-10deg);
  animation: geoFloat 11s ease-in-out infinite;
}

.geo-diamond {
  width: 134px;
  height: 134px;
  left: 9%;
  bottom: 102px;
  border-radius: 26px;
  border: 1px solid rgba(99, 102, 241, 0.28);
  background: linear-gradient(135deg, rgba(255, 255, 255, 0.42), rgba(99, 102, 241, 0.08));
  transform: rotate(22deg);
  animation: geoSpin 16s linear infinite;
}

.geo-stripe {
  width: 214px;
  height: 58px;
  top: 48%;
  right: 6%;
  border-radius: 999px;
  border: 1px solid rgba(14, 165, 233, 0.24);
  background:
    repeating-linear-gradient(
      105deg,
      rgba(255, 255, 255, 0.34) 0,
      rgba(255, 255, 255, 0.34) 14px,
      rgba(14, 165, 233, 0.08) 14px,
      rgba(14, 165, 233, 0.08) 24px
    );
  transform: rotate(-16deg);
  animation: geoFloat 13s ease-in-out infinite reverse;
}

.geo-micro {
  width: 82px;
  height: 82px;
  left: 18%;
  top: 26%;
  border-radius: 16px;
  border: 1px solid rgba(245, 158, 11, 0.3);
  background: linear-gradient(150deg, rgba(255, 255, 255, 0.4), rgba(245, 158, 11, 0.08));
  transform: rotate(12deg);
  animation: geoFloat 9s ease-in-out infinite;
}

@keyframes geoFloat {
  0%,
  100% {
    translate: 0 0;
  }
  50% {
    translate: 0 -8px;
  }
}

@keyframes geoSpin {
  0% {
    transform: rotate(22deg);
  }
  50% {
    transform: rotate(26deg);
  }
  100% {
    transform: rotate(22deg);
  }
}

.auth-panel {
  position: relative;
  z-index: 1;
  width: min(100%, 460px);
  padding: 32px 28px 22px;
  border-radius: 20px;
  background: linear-gradient(160deg, rgba(255, 255, 255, 0.93), rgba(255, 255, 255, 0.86));
  box-shadow:
    0 24px 42px rgba(15, 23, 42, 0.09),
    0 6px 12px rgba(15, 23, 42, 0.04);
  border: 1px solid rgba(219, 227, 239, 0.92);
  backdrop-filter: blur(10px);
}

.auth-panel::before {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: linear-gradient(140deg, rgba(37, 99, 235, 0.08), transparent 28%, transparent 72%, rgba(29, 78, 216, 0.08));
  pointer-events: none;
}

.auth-panel::after {
  content: '';
  position: absolute;
  inset: 0;
  border-radius: inherit;
  padding: 1px;
  background: linear-gradient(125deg, rgba(37, 99, 235, 0.36), rgba(14, 165, 233, 0.22), rgba(99, 102, 241, 0.32));
  -webkit-mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  mask: linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0);
  -webkit-mask-composite: xor;
  mask-composite: exclude;
  pointer-events: none;
}

.auth-header {
  margin-bottom: 18px;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 10px;
}

.brand-mark {
  width: 12px;
  height: 12px;
  border-radius: 4px;
  background: linear-gradient(160deg, #3b82f6, #0ea5e9 55%, #1e40af);
  box-shadow: 0 0 0 5px rgba(37, 99, 235, 0.12);
}

.brand {
  margin: 0;
  font-size: 14px;
  font-weight: 700;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: #1d4ed8;
}

.brand-tagline {
  margin-top: 10px;
  display: inline-flex;
  align-items: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 999px;
  border: 1px solid rgba(37, 99, 235, 0.22);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: 0.03em;
  color: #1e3a8a;
  background: linear-gradient(120deg, rgba(241, 247, 255, 0.96), rgba(233, 244, 255, 0.9));
}

.title {
  margin: 12px 0 0;
  font-size: 24px;
  line-height: 1.3;
  color: var(--auth-text);
  background: linear-gradient(95deg, #0f172a 0%, #1e3a8a 60%, #0f172a 100%);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.subtitle {
  margin: 9px 0 0;
  font-size: 14px;
  line-height: 1.65;
  color: var(--auth-muted);
}

.alert-slot {
  min-height: 0;
  margin-bottom: 12px;
}

.footer-slot {
  margin-top: 18px;
  color: var(--auth-muted);
  font-size: 14px;
  text-align: center;
}

.footer-slot :deep(a) {
  color: var(--auth-primary);
  text-decoration: none;
  font-weight: 600;
}

.footer-slot :deep(a:hover) {
  color: var(--auth-primary-hover);
}

:deep(.auth-form .el-form-item) {
  margin-bottom: 18px;
}

:deep(.auth-form .el-form-item__label) {
  padding-bottom: 6px;
  color: #1f2a44;
  font-weight: 600;
}

:deep(.auth-form .el-input__wrapper) {
  border-radius: 12px;
  border: 1px solid var(--auth-border);
  background: rgba(255, 255, 255, 0.92);
  box-shadow: none;
  padding: 2px 12px;
  min-height: 44px;
  transition: border-color 0.2s ease, box-shadow 0.2s ease, transform 0.2s ease;
}

:deep(.auth-form .el-input__wrapper.is-focus) {
  border-color: var(--auth-primary);
  box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.15);
  transform: translateY(-1px);
}

:deep(.auth-submit.el-button) {
  width: 100%;
  height: 44px;
  border-radius: 12px;
  font-weight: 700;
  letter-spacing: 0.02em;
  border: none;
  background: linear-gradient(135deg, var(--auth-primary) 0%, var(--auth-accent-violet) 100%);
  transition: background-color 0.2s ease, transform 0.15s ease, box-shadow 0.2s ease;
}

:deep(.auth-submit.el-button:hover) {
  background: linear-gradient(135deg, var(--auth-primary-hover) 0%, #4f46e5 100%);
  transform: translateY(-1px);
  box-shadow: 0 10px 20px rgba(59, 130, 246, 0.3);
}

:deep(.auth-submit.el-button:active) {
  background: linear-gradient(135deg, var(--auth-primary-active) 0%, #4338ca 100%);
  transform: translateY(0);
}

:deep(.auth-submit.el-button.is-disabled),
:deep(.auth-submit.el-button.is-loading) {
  background: #8fb0f4;
  box-shadow: none;
}

:deep(.auth-error.el-alert) {
  border-radius: 12px;
  margin-bottom: 4px;
  border: 1px solid rgba(239, 68, 68, 0.25);
  background: rgba(254, 242, 242, 0.92);
}

@media (max-width: 640px) {
  .auth-shell {
    padding: 14px;
  }

  .bg-aurora {
    width: 88vw;
    opacity: 0.24;
  }

  .bg-grid,
  .bg-noise,
  .bg-geo {
    opacity: 0.12;
  }

  .geo-ring,
  .geo-diamond,
  .geo-stripe,
  .geo-micro {
    animation: none;
  }

  .auth-panel {
    width: 100%;
    padding: 24px 16px 18px;
    border-radius: 14px;
  }

  .title {
    font-size: 21px;
  }
}
</style>
