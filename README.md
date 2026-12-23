# Midnight Float

A minimal dark theme for the Code tab in Claude Desktop: a black background, about 50 small lights drifting slowly upward, two soft blue and violet glows, and a faint dot grid that fades toward the center so text stays easy to read. The message box is frosted glass over a soft glow, and a small pixel companion stands on its edge and looks busy while Claude works.

Requires Claude Code 2.1.331 or later. The mod always switches the app to dark mode. The terminal does not draw this theme.

## Install

At the prompt of a Claude Code terminal session:

```
/plugin install midnight-float --marketplace letrucdev/midnight-float
```

Or from a shell:

```
claude plugin install midnight-float --marketplace letrucdev/midnight-float
```

In the desktop app: click + next to the prompt box, choose Plugins, then Add marketplace with `letrucdev/midnight-float`, then Add plugin.

## Turn it on and off

- `/midnight-float off` turns the theme off
- `/midnight-float on` turns it back on
- `/midnight-float` switches between the two

The choice is remembered across sessions. When you switch, a ring of light leaves the message box or returns to it, and the lights and the conversation appear as it passes. The words are only covered for a moment, never changed. Text size and spacing stay as they are until the next session, so the conversation does not jump.

## Customize

Colors, text size, particle count, speed and opacity are in `hooks/settings.ts`. The colors of the moving lights and glows are also set at the top of `hooks/lights.ts`, so change both. The main ones:

| Setting | What it changes | Default |
| --- | --- | --- |
| `COLORS` | The theme's colors | see file |
| `particles` | Number of lights | 50 |
| `speed` | Drift speed: 0.5 is half, 2 is double, 0 is still | 1 |
| `particleOpacity` | Maximum opacity of the lights | 0.35 |
| `glowOpacity`, `glowSeconds` | Strength and cycle length of the glows | 0.12, 20 |
| `footGlow` | Strength of the glow behind the message box | 0.3 |
| `panelOpacity`, `panelBlur` | How solid and how frosted the message box and panels are; a lower blur is lighter on the GPU | 0.5, 18 |
| `fadeSeconds` | How long the theme takes to come in; going out is a little quicker | 1.8 |
| `BUDDY` | Show or move the pixel companion | shown |

When the system asks for reduced motion, the background and the companion stay still, and the conversation is not covered.

The background plays on the GPU. Where it cannot, a simpler picture shows instead, and it goes at once when you turn the theme off.

## License

[MIT](LICENSE). `hooks/make-colors.js` and `hooks/make-colors.d.ts` are copied unchanged from Claude Code's plugin-authoring skill.
