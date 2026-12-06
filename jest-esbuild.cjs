const { transformSync } = require("esbuild");

module.exports = {
  process(source, sourcefile) {
    const { code } = transformSync(source, {
      // Preserve the strict mode of the ES modules Jest executes as CommonJS.
      banner: '"use strict";',
      format: "cjs",
      loader: "js",
      sourcefile,
      sourcemap: "inline",
      target: "esnext",
    });
    return { code };
  },
};
