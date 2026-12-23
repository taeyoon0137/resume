/**
 * Copyright 2026 Taeyoon Lee. All Rights Reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import * as hangul from "hangul-js";

// 같은 텍스트를 입력할 때마다 다시 정제하지 않도록 결과를 보관합니다.
const cleanedTexts = new Map<string, string>();

/**
 * ### 검색용 텍스트 정제
 *
 * 유연한 검색을 위해 텍스트를 정제합니다.
 * 한글/영문/숫자 외 문자와 악센트를 제거하고 소문자로 바꾼 뒤,
 * 자모를 분리하여 중간 검색이 가능하도록 합니다.
 *
 * @param text 정제할 텍스트입니다.
 * @returns 정제된 텍스트입니다.
 */
export function cleanText(text: string): string {
  const cleanedText = cleanedTexts.get(text) ?? createCleanText(text);
  cleanedTexts.set(text, cleanedText);

  return cleanedText;
}

/**
 * ### 텍스트 정제
 *
 * 텍스트를 정제합니다.
 *
 * @param text 정제할 텍스트입니다.
 * @returns 정제된 텍스트입니다.
 */
function createCleanText(text: string): string {
  // 라틴 문자만 기본 글자와 악센트로 분해하여, 아래 정규식에서 악센트만 제거되도록 합니다. (é → e)
  const decomposedText = text.replace(/\p{Script=Latin}/gu, (letter) => letter.normalize("NFD"));

  // 정규식: /[^가-힣a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ]/g
  // '가-힣' : 한글 음절
  // 'a-zA-Z' : 영어 대소문자
  // '0-9' : 숫자
  // 'ㄱ-ㅎㅏ-ㅣ' : 한글 자모
  // ^ : not (이외의 문자들)
  // g : 전역 검색
  return hangul.disassemble(decomposedText.replace(/[^가-힣a-zA-Z0-9ㄱ-ㅎㅏ-ㅣ]/g, "").toLowerCase()).join("");
}
