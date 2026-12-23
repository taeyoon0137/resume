/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import { contentData } from "./content.data";
import { ContentData } from "./contents.type";

// 콘텐츠 원본을 zod 스키마로 검증합니다.
// 서버에서만 실행되는 루트 레이아웃에서 이 모듈을 불러와 zod가 클라이언트 번들에 포함되지 않도록 합니다.
// 잘못된 데이터는 빌드 실패로 드러나도록 합니다.
ContentData.parse(contentData);
