// Cloudflare Turnstile site key（公開值）
// 未設定時報到頁不顯示人機驗證（本機開發用，後端也要同時不設 TURNSTILE_SECRET_KEY）
export const TURNSTILE_SITE_KEY: string = import.meta.env.VITE_TURNSTILE_SITE_KEY || ''
