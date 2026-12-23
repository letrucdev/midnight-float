// Mọi thứ hay chỉnh đều nằm ở đây. Màu viết dạng #RRGGBB.

export const COLORS = {
  page: '#000000', // nền chính
  raised: '#0A0A0A', // bề mặt nổi
  line: '#262626', // viền mảnh
  text: '#EDEDED', // chữ chính
  textSoft: '#A1A1A1', // chữ phụ
  accent: '#5B9DFF', // màu nhấn
  accent2: '#A78BFA', // nhấn phụ
  success: '#4ADE80',
  warning: '#FBBF24',
  danger: '#F87171',
  userBubble: '#171717', // bong bóng tin nhắn của bạn
} as const

export const TYPE = {
  font: 'sans', // sans | serif | mono | code | cursive
  size: 15, // 11 đến 28
  lineHeight: 25, // 12 đến 48, không nhỏ hơn size
  bubbleRadius: 14, // 0 đến 64
} as const

export const MOTION = {
  particles: 50, // số hạt, 0 đến 200
  particleOpacity: 0.35, // độ mờ tối đa của hạt, 0 đến 1
  speed: 1, // tốc độ hạt: 0.5 chậm một nửa, 2 nhanh gấp đôi, 0 đứng yên
  glowOpacity: 0.12, // độ mờ quầng sáng, 0 đến 1
  glowSeconds: 20, // một chu kỳ quầng sáng, tính bằng giây; 0 đứng yên
  dotOpacity: 0.1, // độ mờ lưới chấm ở rìa, 0 đến 1
  panelOpacity: 0.72, // độ đục của các khung nổi trên nền, 0 đến 1
} as const
