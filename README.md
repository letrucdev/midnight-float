# Midnight Float

Giao diện tối, tối giản cho tab Code của Claude Desktop: nền đen, khoảng 50 hạt sáng trôi lên rất chậm, hai quầng sáng xanh và tím, và lưới chấm nhạt dần về giữa để chữ dễ đọc.

Cần Claude Code 2.1.329 trở lên. Mod luôn chuyển ứng dụng sang chế độ tối. Terminal không vẽ giao diện này.

## Cài đặt

Trong một phiên terminal của Claude Code:

```
/plugin install midnight-float --marketplace letrucdev/midnight-float
```

Hoặc từ shell:

```
claude plugin install midnight-float --marketplace letrucdev/midnight-float
```

Trong ứng dụng desktop: bấm + cạnh ô nhập, chọn Plugins, Add marketplace với `letrucdev/midnight-float`, rồi Add plugin.

## Bật và tắt

- `/midnight-float off` để tắt
- `/midnight-float on` để bật lại

## Tùy chỉnh

Màu, cỡ chữ, số hạt, tốc độ và độ mờ đều nằm trong `hooks/settings.ts`, có ghi chú từng dòng.

Khi hệ thống bật "giảm chuyển động", nền đứng yên.
