(() => {
  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function resolveRelativePath(baseDocPath, relPath) {
    if (!relPath || /^(?:https?:|mailto:|#|data:|\/)/i.test(relPath)) {
      return relPath;
    }
    const [cleanPath, hashPart] = relPath.split("#");
    const baseParts = baseDocPath.split("/").slice(0, -1);
    const relParts = cleanPath.split("/");
    const stack = [...baseParts];
    for (const part of relParts) {
      if (!part || part === ".") continue;
      if (part === "..") {
        if (stack.length > 0) stack.pop();
      } else {
        stack.push(part);
      }
    }
    return stack.join("/") + (hashPart ? `#${hashPart}` : "");
  }

  function renderInline(text, baseDocPath) {
    const codeSpans = [];
    let out = String(text).replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeSpans.length;
      codeSpans.push(`<code>${escapeHtml(code)}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    out = escapeHtml(out);

    // Images ![alt](src)
    out = out.replace(/!\[([^\]]*)\]\(([^)\s]+)(?:\s+&quot;[^&]*&quot;)?\)/g, (_, alt, src) => {
      const resolved = resolveRelativePath(baseDocPath, src);
      return `<figure class="md-figure"><button type="button" class="md-img-btn" data-lightbox-src="${escapeHtml(resolved)}" data-lightbox-caption="${escapeHtml(alt || resolved)}"><img src="${escapeHtml(resolved)}" alt="${escapeHtml(alt)}"></button>${alt ? `<figcaption>${escapeHtml(alt)}</figcaption>` : ""}</figure>`;
    });

    // Links [label](href)
    out = out.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const resolved = resolveRelativePath(baseDocPath, href);
      const isExternal = /^https?:\/\//i.test(resolved);
      const isMd = /\.md(?:#.*)?$/i.test(resolved) && !isExternal;
      if (isMd) {
        const cleanDoc = resolved.split("#")[0];
        return `<a href="${escapeHtml(resolved)}" data-md-doc="${escapeHtml(cleanDoc)}">${label}</a>`;
      }
      if (isExternal) {
        return `<a href="${escapeHtml(resolved)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
      }
      return `<a href="${escapeHtml(resolved)}">${label}</a>`;
    });

    // Bold, italic, strikethrough
    out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    out = out.replace(/~~([^~]+)~~/g, "<del>$1</del>");
    out = out.replace(/(^|[^\*])\*([^*]+)\*(?!\*)/g, "$1<em>$2</em>");

    // Restore inline code
    out = out.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSpans[Number(idx)] || "");
    return out;
  }

  function parseFrontmatter(raw) {
    const normalized = raw.replace(/\r\n/g, "\n");
    if (!normalized.startsWith("---\n")) {
      return { meta: [], body: normalized };
    }
    const endIdx = normalized.indexOf("\n---\n", 4);
    if (endIdx === -1) {
      return { meta: [], body: normalized };
    }
    const fmBlock = normalized.slice(4, endIdx);
    const body = normalized.slice(endIdx + 5);
    const meta = [];
    for (const line of fmBlock.split("\n")) {
      const m = line.match(/^([a-zA-Z0-9_-]+):\s*(.+)$/);
      if (m && m[2] !== ">-" && m[2] !== "|") {
        meta.push({ key: m[1], value: m[2].replace(/^["']|["']$/g, "") });
      }
    }
    return { meta, body };
  }

  function splitTableRow(line) {
    return line
      .trim()
      .replace(/^\|/, "")
      .replace(/\|$/, "")
      .split("|")
      .map((cell) => cell.trim());
  }

  function isTableSeparator(line) {
    return /^\s*\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?\s*$/.test(line);
  }

  function renderMarkdown(rawText, baseDocPath) {
    const { meta, body } = parseFrontmatter(rawText);
    const lines = body.split("\n");
    const html = [];
    const headings = [];

    if (meta.length > 0) {
      html.push(
        `<div class="md-frontmatter">${meta
          .map((item) => `<span class="md-meta-chip"><strong>${escapeHtml(item.key)}:</strong> ${escapeHtml(item.value)}</span>`)
          .join("")}</div>`
      );
    }

    let i = 0;
    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      // Fenced code blocks (``` or ~~~)
      const fenceMatch = trimmed.match(/^(`{3,}|~{3,})\s*([a-zA-Z0-9_-]*)/);
      if (fenceMatch) {
        const fenceChar = fenceMatch[1][0];
        const fenceLen = fenceMatch[1].length;
        const lang = fenceMatch[2] || "text";
        const codeLines = [];
        i += 1;
        while (i < lines.length) {
          const closeRe = new RegExp(`^\\s*${fenceChar}{${fenceLen},}\\s*$`);
          if (closeRe.test(lines[i])) {
            i += 1;
            break;
          }
          codeLines.push(lines[i]);
          i += 1;
        }
        const codeText = codeLines.join("\n");
        const langLabel = lang === "mermaid" ? "mermaid 导图源码" : lang;
        html.push(`
          <div class="md-code-block">
            <div class="md-code-head">
              <span class="md-code-lang">${escapeHtml(langLabel)}</span>
              <button type="button" class="btn btn-sm btn-ghost btn-copy" data-copy-text="${escapeHtml(codeText)}" data-copy-label="代码块">
                <span>复制代码</span>
              </button>
            </div>
            <pre><code>${escapeHtml(codeText)}</code></pre>
          </div>
        `);
        continue;
      }

      // Headings
      const headingMatch = trimmed.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        const rawHeading = headingMatch[2].trim();
        const plainHeading = rawHeading.replace(/[`*_~[\]()]/g, "");
        const slug = `md-h-${headings.length + 1}`;
        if (level <= 3) {
          headings.push({ level, text: plainHeading, id: slug });
        }
        html.push(`<h${level} id="${slug}">${renderInline(rawHeading, baseDocPath)}</h${level}>`);
        i += 1;
        continue;
      }

      // Horizontal rule
      if (/^([-*_])\1{2,}\s*$/.test(trimmed)) {
        html.push("<hr>");
        i += 1;
        continue;
      }

      // GFM Table
      if (line.includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitTableRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
          rows.push(splitTableRow(lines[i]));
          i += 1;
        }
        html.push(`
          <div class="md-table-wrap">
            <table class="md-table">
              <thead>
                <tr>${headers.map((h) => `<th>${renderInline(h, baseDocPath)}</th>`).join("")}</tr>
              </thead>
              <tbody>
                ${rows
                  .map(
                    (row) =>
                      `<tr>${headers
                        .map((_, colIdx) => `<td>${renderInline(row[colIdx] || "", baseDocPath)}</td>`)
                        .join("")}</tr>`
                  )
                  .join("")}
              </tbody>
            </table>
          </div>
        `);
        continue;
      }

      // Blockquote
      if (trimmed.startsWith(">")) {
        const quoteLines = [];
        while (i < lines.length && lines[i].trim().startsWith(">")) {
          quoteLines.push(lines[i].trim().replace(/^>\s?/, ""));
          i += 1;
        }
        const quoteHtml = quoteLines
          .filter((l) => l.length > 0)
          .map((l) => `<p>${renderInline(l, baseDocPath)}</p>`)
          .join("");
        html.push(`<blockquote class="md-quote">${quoteHtml}</blockquote>`);
        continue;
      }

      // Unordered list
      if (/^\s*[-*+]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*[-*+]\s+/, "");
          items.push(`<li>${renderInline(itemText, baseDocPath)}</li>`);
          i += 1;
        }
        html.push(`<ul class="md-list">${items.join("")}</ul>`);
        continue;
      }

      // Ordered list
      if (/^\s*\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
          const itemText = lines[i].replace(/^\s*\d+\.\s+/, "");
          items.push(`<li>${renderInline(itemText, baseDocPath)}</li>`);
          i += 1;
        }
        html.push(`<ol class="md-list">${items.join("")}</ol>`);
        continue;
      }

      // Paragraph
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(`{3,}|~{3,})/.test(lines[i].trim()) &&
        !/^#{1,6}\s+/.test(lines[i].trim()) &&
        !/^([-*_])\1{2,}\s*$/.test(lines[i].trim()) &&
        !lines[i].trim().startsWith(">") &&
        !/^\s*[-*+]\s+/.test(lines[i]) &&
        !/^\s*\d+\.\s+/.test(lines[i]) &&
        !(lines[i].includes("|") && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim());
        i += 1;
      }
      const paraText = paraLines.join(" ");
      // Standalone image paragraph shouldn't be wrapped in <p>
      if (/^!\[[^\]]*\]\([^)]+\)$/.test(paraText)) {
        html.push(renderInline(paraText, baseDocPath));
      } else {
        html.push(`<p>${renderInline(paraText, baseDocPath)}</p>`);
      }
    }

    return {
      html: html.join("\n"),
      headings
    };
  }

  window.MarkdownViewer = {
    renderMarkdown,
    resolveRelativePath
  };
})();
