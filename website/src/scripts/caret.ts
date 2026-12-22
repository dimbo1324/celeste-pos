/** Where somebody is writing: the caret on the screen, near enough for a pair of eyes to follow it. */
import type { Spot } from "../lib/room";

let pen: CanvasRenderingContext2D | null = null;

export function caretOf(field: HTMLInputElement | HTMLTextAreaElement): Spot {
  const box = field.getBoundingClientRect();
  const style = getComputedStyle(field);
  const px = (value: string) => parseFloat(value) || 0;
  const pad = px(style.paddingInlineStart);
  const room = Math.max(1, box.width - 2 * pad);
  pen ??= document.createElement("canvas").getContext("2d");
  if (pen) pen.font = `${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;
  const wide = (text: string) => pen?.measureText(text).width ?? 0;
  // An email field tells nobody where its caret is.
  const lines = field.value.slice(0, field.selectionStart ?? field.value.length).split("\n");
  const last = wide(lines.pop() ?? "");
  let x = Math.min(last, room);
  let y = box.height / 2;
  if (field instanceof HTMLTextAreaElement) {
    const above = lines.reduce((sum, line) => sum + Math.max(1, Math.ceil(wide(line) / room)), 0);
    const tall = px(style.lineHeight) || px(style.fontSize) * 1.4;
    x = last % room;
    const row = above + Math.floor(last / room) + 0.5;
    y = Math.min(box.height, px(style.paddingBlockStart) + row * tall - field.scrollTop);
  }
  const start = style.direction === "rtl" ? box.right - pad - x : box.left + pad + x;
  return { x: start, y: box.top + y };
}
