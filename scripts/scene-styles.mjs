import { basename } from 'node:path';

// Astro follows even dynamic imports below client:only islands when collecting page
// CSS. Keep scene-specific styles in the same lazy module graph as their components.
// Vite still compiles CSS (including URLs and @imports), and the browser evaluates
// each module once, in dependency order, before React can mount its first frame.
const styleId = '\0vistep:scene-style:';
const sceneModule = /\/src\/(?:components\/(?:experiments|lab|three)|series)\/.*\.tsx?$/;

export function sceneStyles() {
  return {
    name: 'vistep:scene-styles',
    apply: 'build',
    enforce: 'pre',
    async resolveId(id, importer) {
      if (!id.endsWith('.css') || id.endsWith('.module.css') || !sceneModule.test(importer)) return;
      const sheet = await this.resolve(id, importer, { skipSelf: true });
      if (sheet && !sheet.external) return `${styleId}${sheet.id}.js`;
    },
    load(id) {
      if (!id.startsWith(styleId)) return;
      const path = id.slice(styleId.length, -3);
      return `import css from ${JSON.stringify(path + '?inline')};
        if (typeof document !== 'undefined') {
          const style = document.createElement('style');
          style.dataset.sceneStyle = ${JSON.stringify(basename(path))};
          style.textContent = css;
          document.head.append(style);
        }`;
    },
  };
}
