/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

/**
 * ### SVG 로더
 *
 * SVG 파일을 React 컴포넌트로 바꾸는 webpack 로더입니다.
 * 컴포넌트에 전달한 속성은 `<svg>` 요소에 적용합니다.
 *
 * @param source SVG 파일의 내용입니다.
 * @returns 컴포넌트를 내보내는 모듈 코드입니다.
 */
export default function svgLoader(source) {
  const [, attributes, children] = /<svg\s([^>]*)>(.*)<\/svg>/s.exec(source.replace(/\s+/g, " "));
  const props = Object.fromEntries(
    Array.from(attributes.matchAll(/([\w:-]+)="([^"]*)"/g), ([, name, value]) => [name, value]),
  );

  return `import { createElement } from "react";
const children = ${JSON.stringify({ __html: children.trim() })};
const Svg = (props) => createElement("svg", { ...${JSON.stringify(props)}, ...props, dangerouslySetInnerHTML: children });
export default Svg;`;
}
