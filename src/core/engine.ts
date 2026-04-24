export class Engine {
  /**
   * Biên dịch (compile) template HTML với Handlebars-like syntax
   */
  static async compile(
    html: string,
    locals: Record<string, any> = {},
    resolveComponent: (name: string, scopeName?: string) => Promise<{ content: string; locals?: Record<string, any> }>
  ): Promise<string> {
    // 1. Process include (Component Injection)
    let result = await this.parseIncludes(html, locals, resolveComponent);

    // 2. Process Handlebars Blocks ({{#if}}, {{#each}})
    result = await this.parseBlocks(result, locals);

    // 3. Process Variables ({{ user.name }})
    result = this.parseVariables(result, locals);

    return result;
  }

  private static async parseIncludes(
    html: string,
    locals: Record<string, any>,
    resolveComponent: (name: string, scopeName?: string) => Promise<{ content: string; locals?: Record<string, any> }>
  ): Promise<string> {
    const regex = /\{\{include\s+["']?([^"'\s}]+)["']?(?:\s+with\s+["']?([^"'\s}]+)["']?)?\s*\}\}/g;
    const parts: string[] = [];
    let lastIndex = 0;
    let match: RegExpExecArray | null;

    while ((match = regex.exec(html)) !== null) {
      const [fullMatch, componentName, scopeName] = match;
      const startIndex = match.index;
      
      parts.push(html.slice(lastIndex, startIndex));
      
      try {
        // Engine delegate hoàn toàn việc resolve scopeName cho callback (Renderer)
        const { content: componentContent, locals: componentLocals } = await resolveComponent(componentName, scopeName);
        
        let childLocals = componentLocals || {};
        
        // Đệ quy compile component con
        const parsedContent = await this.compile(componentContent, childLocals, resolveComponent);
        parts.push(parsedContent);
      } catch (e) {
        parts.push(`<!-- Error loading component '${componentName}': ${e instanceof Error ? e.message : String(e)} -->`);
      }
      
      lastIndex = startIndex + fullMatch.length;
    }
    
    parts.push(html.slice(lastIndex));
    return parts.join("");
  }

  private static async parseBlocks(html: string, locals: Record<string, any>): Promise<string> {
     // Tìm block mở đầu tiên
     const blockRegex = /\{\{#(if|each)\s+([^}]+)\}\}/;
     const match = html.match(blockRegex);
     if (!match) return html;

     const tagType = match[1]; // 'if' hoặc 'each'
     const variablePath = match[2].trim();
     const startIdx = match.index!;
     const afterStartIdx = startIdx + match[0].length;

     // Tìm block đóng tương ứng (hỗ trợ nested)
     const startTagRegex = new RegExp(`\\{\\{#${tagType}\\s+[^}]+\\}\\}`, 'g');
     const endTagRegex = new RegExp(`\\{\\{/${tagType}\\}\\}`, 'g');

     let depth = 1;
     let currentIdx = afterStartIdx;
     let endIdx = -1;

     while (depth > 0 && currentIdx < html.length) {
       startTagRegex.lastIndex = currentIdx;
       endTagRegex.lastIndex = currentIdx;

       const nextStart = startTagRegex.exec(html);
       const nextEnd = endTagRegex.exec(html);

       if (!nextEnd) {
         throw new Error(`[Engine] Missing closing tag for {{#${tagType} ${variablePath}}}`);
       }

       // Nếu gặp thẻ mở trước thẻ đóng -> Nested block
       if (nextStart && nextStart.index < nextEnd.index) {
         depth++;
         currentIdx = nextStart.index + nextStart[0].length;
       } else {
         depth--;
         currentIdx = nextEnd.index + nextEnd[0].length;
         if (depth === 0) {
           endIdx = nextEnd.index;
         }
       }
     }

     if (endIdx === -1) {
        throw new Error(`[Engine] Missing closing tag for {{#${tagType} ${variablePath}}}`);
     }

     const innerContent = html.substring(afterStartIdx, endIdx);
     const prefix = html.substring(0, startIdx);
     const suffix = html.substring(currentIdx); // sau thẻ đóng

     let processedInner = "";
     const value = this.getVariable(variablePath, locals);

     if (tagType === 'if') {
       if (value) {
         processedInner = await this.parseBlocks(innerContent, locals);
       }
     } else if (tagType === 'each') {
       if (Array.isArray(value)) {
         for (const item of value) {
           const itemLocals = { ...locals, this: item };
           processedInner += await this.parseBlocks(innerContent, itemLocals);
         }
       }
     }

     // Parse đệ quy các phần còn lại
     const processedPrefix = prefix; // Đã chắc chắn không có block
     const processedSuffix = await this.parseBlocks(suffix, locals);

     return processedPrefix + processedInner + processedSuffix;
  }

  private static parseVariables(html: string, locals: Record<string, any>): string {
    const varRegex = /\{\{\s*([^#\/\{\}]+)\s*\}\}/g;
    return html.replace(varRegex, (match, path) => {
      const trimmed = path.trim();
      if (trimmed.startsWith('include ')) return match;
      
      const val = this.getVariable(trimmed, locals);
      return val !== undefined && val !== null ? String(val) : "";
    });
  }

  private static getVariable(path: string, locals: Record<string, any>): any {
    if (path === 'this') return locals['this'];
    const parts = path.split('.');
    let current = locals;
    for (const part of parts) {
      if (current === undefined || current === null) return undefined;
      current = current[part];
    }
    return current;
  }
}
