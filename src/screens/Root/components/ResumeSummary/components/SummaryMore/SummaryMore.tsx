/**
 * Copyright 2026 Taeyoon Lee. All rights reserved.
 *
 * This source code is licensed under the MIT license found in the
 * LICENSE file in the root directory of this source tree.
 */

import Link from "next/link";

import * as stylex from "@stylexjs/stylex";

import { Text } from "@/elements";

import { colors } from "../../../../../../styles/variable/colors.stylex";

import type { SummaryMoreProps } from "./SummaryMore.type";

const SummaryMore = ({ label, href }: SummaryMoreProps) => {
  return (
    <Link href={href} scroll={false} {...stylex.props(styles.moreButton)}>
      <Text kind="body-a2-medium" color={colors.contentGrayA2}>
        {label}
      </Text>
    </Link>
  );
};

const styles = stylex.create({
  moreButton: {
    marginBottom: 16,
    textDecoration: {
      default: "none",
      ":hover": "underline",
    },
    textDecorationColor: colors.contentGrayA3,
  },
});

export default SummaryMore;
