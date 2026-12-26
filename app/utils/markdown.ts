import MarkdownIt from 'markdown-it'
import highlight from 'highlight.js/lib/core'
import bash from 'highlight.js/lib/languages/bash'
import css from 'highlight.js/lib/languages/css'
import javascript from 'highlight.js/lib/languages/javascript'
import json from 'highlight.js/lib/languages/json'
import python from 'highlight.js/lib/languages/python'
import sql from 'highlight.js/lib/languages/sql'
import typescript from 'highlight.js/lib/languages/typescript'
import xml from 'highlight.js/lib/languages/xml'
import yaml from 'highlight.js/lib/languages/yaml'

for (const [name, language] of Object.entries({ bash, css, javascript, json, python, sql, typescript, xml, yaml })) {
  highlight.registerLanguage(name, language)
}

const markdown = new MarkdownIt({ html: false, linkify: true, breaks: false })

markdown.renderer.rules.fence = (tokens, index) => {
  const token = tokens[index]!
  const language = token.info.trim().split(/\s+/, 1)[0]?.toLowerCase() ?? ''
  const contents = highlight.getLanguage(language)
    ? highlight.highlight(token.content, { language, ignoreIllegals: true }).value
    : markdown.utils.escapeHtml(token.content)
  const label = language ? `<span class="code-language">${markdown.utils.escapeHtml(language)}</span>` : ''
  return `<pre class="code-block">${label}<code class="hljs">${contents}</code></pre>\n`
}

const defaultImage = markdown.renderer.rules.image!
markdown.renderer.rules.image = (tokens, index, options, env, renderer) => {
  const token = tokens[index]!
  token.attrSet('loading', 'lazy')
  token.attrSet('decoding', 'async')
  return defaultImage(tokens, index, options, env, renderer)
}

export function renderMarkdown(source: string) {
  return markdown.render(source)
}
