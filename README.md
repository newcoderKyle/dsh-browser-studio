# Browser Studio for DeepSeek Harness

[English](README.md) | [简体中文](README.zh.md)

Browser Studio is an open-source plugin for [DeepSeek Harness](https://github.com/deepseek-ai/deepseek-harness) that turns the built-in right-sidebar browser into an immersive visual review workspace. Pick elements on a live page, leave comments, preview style changes, and keep working with your agent in a liquid-glass floating chat window over the fullscreen browser.

> Status: working local bundle. Not yet published to npm or listed in a plugin market.

## Highlights

- **Page element annotations** — Pick an element directly on the page, write a comment, and attach it to the current conversation as a compact chip. No prompt text is pasted into the composer.
- **Live style editing** — Adjust text color, background color, opacity, font family, font size, font weight, corner radius, and padding with immediate page preview. Cancel restores the original inline styles; submit records the style diff with the annotation.
- **Native composer integration** — Annotations use DSH's composer reference mechanism. The selector, element text and attributes, page position, comment, and style diff travel as hidden structured context and are sent to the model with the next message. Sent messages render compact annotation chips instead of raw payloads.
- **Fullscreen liquid-glass chat** — Enter fullscreen with the browser's existing fullscreen button. A draggable, resizable floating chat window appears above the page, with a translucent theme-aware surface, backdrop blur, specular rim highlights, and reduced-motion / reduced-transparency fallbacks.
- **Collapse, minimize, and auto-expand** — Collapse the transcript into a compact bar that keeps the native composer available, minimize to a floating button, and automatically expand when a message, steering input, or command is submitted from the collapsed state.
- **One native conversation** — The floating window temporarily presents the current Session's single resident Conversation body. It does not mount a second InputBar or bind a second Lexical editor, so attachments, commands, skills, permission controls, model selection, IME composition, and annotation chips keep using the same native UI.

## Requirements

- DeepSeek Harness **Desktop** (tested with DSH `0.4.0-rc.2` on macOS).
- The Web profile is not supported: page annotation relies on Electron's `<webview>` bridge, while Web pages run in cross-origin iframes.
- No third-party runtime dependencies and no install scripts.

## Install

This repository is not yet published as an npm package. Clone it and add the folder as a local bundle:

```bash
git clone https://github.com/newcoderKyle/dsh-browser-studio.git
```

1. In DSH Desktop, open **Plugins**.
2. Choose **Add plugin** and select the cloned `dsh-browser-studio` directory.
3. Enable **Browser Studio** (shown as **浏览器工作台** in Chinese).

For local development, the Desktop profile entry can link to this directory. After editing `client.js`, trigger a plugin enable/recompose action or restart the app to load the updated Client module.

## Use

1. Open a browser tab from the right sidebar or press `Cmd+T`.
2. Click **页面标注** in the browser toolbar, hover a page element, and click it. A blue outline and an inline comment bubble appear.
3. Write a comment and press Enter or click the arrow. The annotation is attached to the current conversation composer as a compact chip, and the page keeps a numbered marker.
4. Click the sliders button in the comment bubble to open the style panel. Changes preview live. **取消** restores the pre-preview styles and returns to the comment bubble; the arrow submits the comment and style diff together. Re-selecting an annotated element reopens its existing comment and styles.
5. Use the composer chip's `×` button to remove an annotation, or the `···` menu to locate the element, copy the comment, or remove it. The trash button in the browser toolbar clears every annotation on the current page and removes their chips.
6. Click the browser's existing fullscreen control to open the floating chat window. Drag the header to move it, drag the lower-right three-dot grip to resize it, use the chevron button to collapse or expand the transcript, and use the minimize button to shrink it to a circular button in the bottom-right corner. Click that button to restore the window.
7. While collapsed, sending a message, steering a running turn, or submitting a command automatically expands the conversation so the sent message and reply are visible.

## Privacy and security

- Browser Studio runs locally and makes no network requests of its own.
- Annotations, style diffs, and floating-window geometry are kept in local browser storage.
- Annotation context is sent to the model only when you send the next message through DSH. The hidden context can include page URL and title, CSS selector, element text and attributes, page position, comment, and style changes. Avoid annotating sensitive pages unless that data should be shared with your configured model.
- For element pickup and style preview, the plugin injects a self-contained script into the active page through Electron's `executeJavaScript`. It operates on the top-level document and does not bypass cross-origin iframe restrictions.
- The plugin contains no runtime dependencies, install scripts, analytics, or telemetry.

## Limitations

- Desktop only; macOS is the currently tested platform. Windows and Linux are untested.
- Cross-origin iframe contents cannot be picked.
- Style edits modify temporary inline styles on the visited page and store restoration data. Deleting an annotation or clearing the page restores the original inline styles. Reloading the page reapplies saved styles to matching selectors.
- The floating chat reuses the current Session's single resident conversation DOM instead of rendering a second conversation. While the browser is fullscreen, plugin styles temporarily position that body inside the glass frame; minimizing or exiting fullscreen returns the same body to the normal conversation column.
- DSH is in developer preview and core DOM contracts may change. The plugin couples to native conversation and browser markers for layout and reference-chip integration; verify compatibility after upgrading DSH.

## Project structure

- `client.js` — single-file Client runtime module containing the browser view, annotation picker, floating chat controller, injected page scripts, and styles.
- `index.js` — minimal Host entry.
- `cordis.patch.yml` — bundle patch that registers the plugin entry.
- `locale/` — plugin-manager metadata in English and Chinese.
- `docs/DETAIL.md` — detailed Chinese technical and usage notes.
- `icon.svg` — plugin icon.

Functions sent into pages with `executeJavaScript` are serialized via `Function#toString()` and must stay self-contained.

## Development

```bash
npm run check
```

This runs `node --check` on the client and host entry files. Manual regression checks should cover page loading, element pickup, comment submission, style preview and cancel, annotation chip removal and clearing, fullscreen floating chat, collapse/expand, minimize/restore, drag/resize, and sending from the collapsed state.

## License

[MIT](LICENSE) © 2026 newcoderKyle
