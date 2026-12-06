/**
 * @fileoverview A sheet read as pages rather than one scroll.
 * @description A monster sheet is long, and most of it is not what a reader
 * wants this turn.
 *
 * @module modules/library/presentation/components/slots/sheet/Sheet
 * @version 2.0.0
 * @author Typeir
 * @since 2026-09-08
 */

'use client';

import { useResizeSignal, useStuck } from '@/lib/hooks/motion';
import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';
import {
  anchorsOf,
  byAnchor,
  byRank,
  labelsOf,
  readDivisions,
  type Division,
  type DivisionProps,
} from '../utils/divisions';
import { CardFoldProvider } from '../utils/cardFold';
import { foldHolders, rebuild } from './sheetFolding';
import { measureSheet } from './sheetMeasure';
import { unprefixed } from './sheetNames';
import { useSheetSpy } from './sheetSpy';
import SheetBar from './SheetBar';
import styles from './sheet.module.scss';

/**
 * Props for the sheet.
 *
 * @property {string} [pages] - Anchors of the divisions to page, comma separated,
 * each optionally followed by `: Label`; every subsection at `level` when absent
 * @property {number} [level] - Heading rank whose divisions become pages
 * @property {number} [nest] - How deep a division must nest before it collapses
 * @property {boolean} [closed] - Start the collapsed divisions folded away
 * @property {ReactNode} [children] - The sheet's divisions
 */
export interface SheetProps {
  pages?: string;
  level?: number | string;
  nest?: number;
  closed?: boolean;
  foot?: boolean;
  multi?: boolean;
  children?: ReactNode;
}

/**
 * The rank the sheet around this one pages at, or zero outside any.
 *
 * @description A page carries one first-level heading, its title, so a sheet
 * inside a sheet opens one rank below the one holding it.
 */
const SheetRank = React.createContext(0);

/**
 * Sheet component.
 *
 * @remarks A node before the first page stays above the selector, and a later
 * one belongs to the page before it unless it is a rule.
 * @remarks Reads the header's resting line off the strip so that the breakpoint
 * stays in the stylesheet.
 * @remarks A footer bar lists the sheets of a page, rests at the bottom and is
 * grounded from the start.
 * @remarks The header and the pages share one box because a sticky element
 * travels only inside its containing block.
 *
 * @description The selector sticks to the top of the viewport and grows once it
 * does
 *
 * @param {SheetProps} props - Component props
 * @returns {JSX.Element} The sheet
 */
const Sheet: React.FC<SheetProps> = ({
  pages: wantedList,
  level,
  nest = 1,
  closed = false,
  foot = false,
  multi = false,
  children,
}) => {
  const outer = React.useContext(SheetRank);
  /**
   * Heading rank that makes a page, as a number because content gives text; by
   * default the rank below the sheet around this one.
   */
  const rank = multi
    ? 2
    : level === undefined
      ? Math.max(2, outer + 1)
      : typeof level === 'number'
        ? level
        : Number(level) || 2;
  /**
   * Pages of the sheet, memoized because reading them walks every node of a
   * creature.
   */
  const { lead, pages, labels } = React.useMemo(() => {
    /** Pages named by the author; without names every subsection is one. */
    const named = anchorsOf(wantedList);
    const wanted = named.size > 0 ? byAnchor(named) : byRank(rank);
    const read: ReactNode[] = [];
    const held: Division[] = [];

    for (const part of readDivisions(children, wanted)) {
      if (part.kind === 'division') {
        held.push(part.division);
        continue;
      }
      if (held.length === 0) read.push(part.node);
      else if (!React.isValidElement(part.node) || part.node.type !== 'hr') {
        held[held.length - 1].body.push(part.node);
      }
    }

    return { lead: read, pages: held, labels: labelsOf(wantedList) };
  }, [children, rank, wantedList]);

  const strip = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const shell = useRef<HTMLDivElement>(null);
  const rack = useRef<HTMLDivElement>(null);
  const [offset, setOffset] = useState(0);
  const { stuck } = useStuck(strip, offset);
  /**
   * Section the reader has reached; every section is rendered at its full
   * height.
   */
  const active = useSheetSpy(rack, strip, shell, pages.length);

  useEffect(() => {
    const read = () => {
      const row = strip.current;
      if (row) setOffset(parseFloat(getComputedStyle(row).top) || 0);
    };
    read();
    window.addEventListener('resize', read);
    return () => window.removeEventListener('resize', read);
  }, []);

  const measure = useCallback(() => {
    const box = body.current;
    const shelf = shell.current;
    if (box && shelf) measureSheet(box, shelf);
  }, []);

  useResizeSignal(() => document.body, measure);

  /**
   * Scrolls to a section; the bar follows from the scroll position and is not
   * set here.
   */
  const turn = useCallback((index: number) => {
    const section = rack.current?.children[index];
    section?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);


  /**
   * Page bodies, kept by reference so that a page nobody turned to does not
   * render again.
   */
  const bodies = React.useMemo(
    () =>
      pages.map((entry, index) => (
        <CardFoldProvider key={index} value={true}>
          {rebuild(
            entry,
            multi ? entry.body : foldHolders(entry.body, nest, closed),
          )}
        </CardFoldProvider>
      )),
    [pages, multi, nest, closed],
  );

  if (pages.length === 0) return <>{children}</>;

  const printed = multi ? unprefixed(pages) : pages.map((page) => page.name);
  const bar = (
    <SheetBar
      pages={pages}
      names={printed}
      labels={labels}
      active={active}
      foot={foot}
      stuck={stuck}
      innerRef={strip}
      onTurn={turn}
    />
  );

  return (
    <SheetRank.Provider value={rank}>
      <div
        ref={shell}
        className={styles.sheet}
        data-sheet
        data-foot={foot ? 'true' : undefined}
        data-multi={multi ? 'true' : undefined}
>
        {lead}
        <div
          ref={body}
          className={styles.body}
          data-foot={foot ? 'true' : undefined}>
          {!foot && bar}
          <div ref={rack} className={styles.stack}>
            {pages.map((entry, index) => (
              <div
                key={entry.anchor}
                className={styles.page}
                data-sheet-page
                data-anchor={entry.anchor}
                data-reading={index === active ? 'true' : undefined}>
                {bodies[index]}
              </div>
            ))}
          </div>
        </div>
        {foot && bar}
      </div>
    </SheetRank.Provider>
  );
};

Sheet.displayName = 'Sheet';

export default Sheet;
