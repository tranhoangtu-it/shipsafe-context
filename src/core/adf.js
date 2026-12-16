/**
 * Atlassian Document Format (ADF) & Confluence Storage HTML to plain Markdown/text extractor.
 */

export function adfToText(node) {
  if (node == null) return "";
  if (typeof node === "string") return node;
  if (Array.isArray(node)) return node.map(adfToText).filter(Boolean).join("\n");
  if (typeof node !== "object") return String(node);

  const type = node.type;
  if (type === "text") {
    let text = node.text || "";
    if (Array.isArray(node.marks)) {
      const linkMark = node.marks.find((m) => m && m.type === "link" && m.attrs?.href);
      if (linkMark && !text.includes(linkMark.attrs.href)) {
        text = `${text} (${linkMark.attrs.href})`;
      }
    }
    return text;
  }

  if (type === "inlineCard" || type === "blockCard" || type === "embedCard") {
    return node.attrs?.url ? `[Link: ${node.attrs.url}]` : "";
  }

  if (type === "hardBreak") return "\n";

  if (type === "taskItem") {
    const checked = node.attrs?.state === "DONE" ? "x" : " ";
    const inner = Array.isArray(node.content) ? node.content.map(adfToText).join("") : "";
    return `- [${checked}] ${inner}`;
  }

  if (type === "listItem") {
    const inner = Array.isArray(node.content) ? node.content.map(adfToText).join(" ") : "";
    return `- ${inner}`;
  }

  if (type === "heading") {
    const level = Math.min(Math.max(Number(node.attrs?.level) || 2, 1), 6);
    const inner = Array.isArray(node.content) ? node.content.map(adfToText).join("") : "";
    return `${"#".repeat(level)} ${inner}`;
  }

  if (type === "codeBlock") {
    const lang = node.attrs?.language || "";
    const inner = Array.isArray(node.content) ? node.content.map(adfToText).join("") : "";
    return `\`\`\`${lang}\n${inner}\n\`\`\``;
  }

  if (Array.isArray(node.content)) {
    const sep = ["paragraph", "blockquote", "panel", "doc", "bulletList", "orderedList", "taskList", "tableRow"].includes(type)
      ? (type === "paragraph" ? "" : "\n")
      : " ";
    return node.content.map(adfToText).filter((s) => s !== "").join(sep);
  }

  return "";
}

export function stripHtmlToText(html) {
  if (typeof html !== "string" || !html) return "";
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<\/(p|div|h[1-6]|li|tr|br)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/[ \t]+/g, " ")
    .replace(/\n[ \t]+/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function extractConfluencePageIds(text, remoteLinks = []) {
  const ids = new Set();
  const candidates = [text || ""];
  for (const rl of remoteLinks || []) {
    if (rl?.object?.url) candidates.push(rl.object.url);
    if (rl?.globalId) candidates.push(rl.globalId);
  }
  const combined = candidates.join("\n");
  // Match Confluence Cloud URLs: /wiki/spaces/.../pages/12345678/... or pageId=12345678
  const patterns = [
    /\/wiki\/spaces\/[^/\s]+\/pages\/(\d+)/gi,
    /\/pages\/(\d+)(?:\/|\?|$|\s|\))/gi,
    /[?&]pageId=(\d+)/gi,
    /appId=[^&]+&pageId=(\d+)/gi,
  ];
  for (const re of patterns) {
    let m;
    while ((m = re.exec(combined)) !== null) {
      ids.add(m[1]);
    }
  }
  return [...ids].slice(0, 5);
}
