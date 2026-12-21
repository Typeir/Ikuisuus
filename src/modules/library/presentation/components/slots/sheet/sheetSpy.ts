/**
 * @fileoverview What the bar over a sheet says the reader is looking at.
 * @module modules/library/presentation/components/slots/sheet/sheetSpy
 * @version 3.1.0
 * @author Typeir
 * @since 2026-09-10
 */

'use client';

import { READING_LINE } from '@/lib/constants/reading';
import { watchViewport } from '@/lib/utils/motion';
import { atPageEnd } from '@/lib/utils/atPageEnd';
import { useEffect, useState } from 'react';
import type { RefObject } from 'react';

/**
 * Says which section of a sheet the reader has reached, and how far through.
 *
 * @remarks Only watches the page, once per shared frame, and never moves it.
 * @remarks Progress is measured over what the page can scroll and is written as
 * a property because only a gradient reads it.
 * @remarks At the end of the page, or past the sheet, the last section counts
 * as reached.
 *
 * @param {RefObject<HTMLElement | null>} rack - The element holding the sections.
 * @param {RefObject<HTMLElement | null>} strip - The bar, which draws the progress.
 * @param {RefObject<HTMLElement | null>} shell - The sheet, whose length is the progress.
 * @param {number} sections - How many sections the sheet holds.
 * @returns {number} The section being read.
 */
export function useSheetSpy(
  rack: RefObject<HTMLElement | null>,
  strip: RefObject<HTMLElement | null>,
  shell: RefObject<HTMLElement | null>,
  sections: number,
): number {
  const [at, setAt] = useState(0);

  useEffect(() => {
    const stack = rack.current;
    const sheet = shell.current;
    if (!stack || !sheet || sections < 2) return;

    return watchViewport(() => {
      const line = window.innerHeight * READING_LINE;
      const done = atPageEnd(
        window.scrollY,
        window.innerHeight,
        document.documentElement.scrollHeight,
      );
      const pages = stack.children;

      let reached = 0;
      for (let index = 0; index < pages.length; index += 1) {
        if (pages[index].getBoundingClientRect().top <= line) reached = index;
      }
      if (done) reached = Math.max(0, pages.length - 1);
      setAt((held) => (held === reached ? held : reached));

      const box = sheet.getBoundingClientRect();
      if (box.height <= 0) return;

      /**
       * Height behind the line, drawn as a share of what can be scrolled so
       * that the bar is empty at the top of the page and full at its foot.
       */
      const behind = line - box.top;
      const remaining = Math.max(
        0,
        document.documentElement.scrollHeight -
          window.innerHeight -
          window.scrollY,
      );
      const first = Math.max(0, behind - window.scrollY);
      const last = Math.min(box.height, behind + remaining);
      const span = last - first;

      const through =
        done || span <= 0
          ? 1
          : Math.min(1, Math.max(0, (behind - first) / span));
      strip.current?.style.setProperty('--sheet-read', `${through}`);
    });
  }, [rack, strip, shell, sections]);

  return at;
}
