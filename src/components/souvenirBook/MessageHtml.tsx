import { createElement, type ReactNode } from 'react';

/** The tags `MessageHtmlSanitizer` keeps. Links print as plain text. */
const TAGS = new Set(['p', 'strong', 'b', 'em', 'i', 'u', 'h2', 'h3', 'ul', 'ol', 'li', 'blockquote']);

function toNodes(parent: Node): ReactNode[] {
  return Array.from(parent.childNodes).map((node, index) => {
    if (node.nodeType === Node.TEXT_NODE) return node.textContent;
    if (node.nodeType !== Node.ELEMENT_NODE) return null;
    const tag = node.nodeName.toLowerCase();
    if (tag === 'br') return <br key={index} />;
    if (tag === 'script' || tag === 'style') return null;
    return createElement(TAGS.has(tag) ? tag : 'span', { key: index }, ...toNodes(node));
  });
}

/** A saved rich-text message, rebuilt from its allowed tags without any attributes. */
export function MessageHtml({ html }: { html: string }) {
  return <>{toNodes(new DOMParser().parseFromString(html, 'text/html').body)}</>;
}
