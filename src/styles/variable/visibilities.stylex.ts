/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import * as stylex from "@stylexjs/stylex";

/**
 * ### 미디어 쿼리
 *
 * 다크모드용 미디어 쿼리를 정의합니다.
 */
const DARK = "@media (prefers-color-scheme: dark)";

const lightVisibilities = {
  light: "visible",
  dark: "hidden",
} as const;

const darkVisibilities = {
  light: "hidden",
  dark: "visible",
} as const;

/**
 * ### 테마별 표시 여부
 *
 * 테마별로 요소의 `visibility` 값을 정의합니다.
 */
export const visibilities = stylex.defineVars({
  light: {
    default: lightVisibilities.light,
    [DARK]: darkVisibilities.light,
  },
  dark: {
    default: lightVisibilities.dark,
    [DARK]: darkVisibilities.dark,
  },
});

/**
 * ### 라이트 테마
 *
 * 시스템 설정과 무관하게 라이트 테마용 요소만 표시합니다.
 */
export const lightVisibility = stylex.createTheme(visibilities, lightVisibilities);

/**
 * ### 다크 테마
 *
 * 시스템 설정과 무관하게 다크 테마용 요소만 표시합니다.
 */
export const darkVisibility = stylex.createTheme(visibilities, darkVisibilities);
