/**
 * Copyright 2026 Taeyoon Lee. All Rights Reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

const path = require("node:path");

const dev = process.env.NODE_ENV !== "production";

module.exports = {
  presets: [
    [
      "next/babel",
      {
        // 대상 브라우저를 지정하지 않으면 코드가 ES5로 변환되면서 Next.js 개발 도구까지 번들에 남습니다.
        // 서버 번들은 next/babel이 실행 중인 Node.js 버전에 맞춰 따로 변환합니다.
        "preset-env": {
          targets: { chrome: "93", edge: "93", firefox: "92", ios: "15.4", safari: "15.4" },
        },
      },
    ],
  ],
  plugins: [
    [
      "@stylexjs/babel-plugin",
      {
        dev,
        runtimeInjection: false,
        enableInlinedConditionalMerge: true,
        treeshakeCompensation: true,
        aliases: {
          "@/*": [path.join(__dirname, "src/*")],
        },
        unstable_moduleResolution: {
          type: "commonJS",
          rootDir: __dirname,
        },
      },
    ],
  ],
};
