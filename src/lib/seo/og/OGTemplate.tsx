/**
 * @fileoverview OG image JSX template for satori.
 *
 * @module lib/seo/og/OGTemplate
 * @version 1.0.0
 * @author Typeir
 * @since 2026-04-23
 */
/* eslint-disable @next/next/no-img-element */

import React from 'react';
import type { OGCardData } from './data';
import { OG_HEIGHT, OG_TOKENS, OG_WIDTH } from './tokens';

/**
 * Props for the OGTemplate component.
 *
 * @interface OGTemplateProps
 * @property {OGCardData} data - Resolved card metadata
 * @property {string} [imageUrl] - Absolute URL to the entity image; omitted when not available
 * @property {string} [backgroundImageUrl] - Absolute URL to the full-bleed background image rendered at low opacity
 * @property {string} [description] - Short flavour text for the border-left block
 */
export interface OGTemplateProps {
  data: OGCardData;
  imageUrl?: string;
  backgroundImageUrl?: string;
  description?: string;
}

/**
 * Derives a human-readable type/rarity tag line from card data.
 *
 * @param {OGCardData} data - Card metadata
 * @returns {string} Formatted tag line
 */
function buildTagLine(data: OGCardData): string {
  if (data.rarity && data.itemType) {
    return `${data.rarity} ${data.itemType}`;
  }
  if (data.rarity) return data.rarity;
  if (data.creatureType) return data.creatureType;
  if (data.level) return data.level;
  if (data.subLabel) return data.subLabel;
  return '';
}

/**
 * Satori-compatible JSX card template for OG image generation.
 *
 * @remarks The entity image covers about 60% of the canvas.
 * @remarks The title is baseline-aligned word spans because satori cannot flow
 * mixed fonts inside one text run.
 * @remarks Keep the drop cap at `lineHeight` 1.24 or more ((asc - desc) / upem
 * of Empyrean) because satori clips ink outside the line box.
 * @remarks The drop cap's negative margins trim the side bearing and the
 * descender reserve around its ink.
 * @remarks Concentric circles at element opacity stand in for the site's
 * blurred radial because satori composites gradient alpha and shadow edges too
 * dark.
 * @remarks The title column's `paddingTop` of 51 puts its first baseline (48px
 * down at Junicode 62px/1.1) on the drop cap's ink bottom (99px down).
 * @remarks `lineClamp` keeps a long description off the attribution whatever
 * the line count of the title.
 *
 * @param {OGTemplateProps} props - Template data and optional image URL
 * @returns {React.ReactElement} JSX element tree for satori
 */
export function OGTemplate({
  data,
  imageUrl,
  backgroundImageUrl,
  description,
}: OGTemplateProps): React.ReactElement {
  const tagLine = buildTagLine(data);
  const watermarkText =
    description && description.length > 203
      ? `${description.slice(0, 200)}…`
      : description;

  return (
    <div
      style={{
        display: 'flex',
        width: OG_WIDTH,
        height: OG_HEIGHT,
        backgroundColor: OG_TOKENS.bg,
        fontFamily: '"Inter", sans-serif',
        position: 'relative',
        overflow: 'hidden',
      }}>
      {backgroundImageUrl ? (
        <img
          src={backgroundImageUrl}
          alt=''
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: OG_WIDTH,
            height: OG_HEIGHT,
            objectFit: 'cover',
            opacity: 0.12,
          }}
        />
      ) : null}

      <div
        style={{
          position: 'absolute',
          right: -96,
          top: -95,
          width: 820,
          height: 820,
          background: `radial-gradient(ellipse 70% 60% at 55% 50%, ${OG_TOKENS.emphasis}26 0%, ${OG_TOKENS.transparent} 70%)`,
        }}
      />

      {imageUrl ? (
        <img
          src={imageUrl}
          alt={data.title}
          style={{
            position: 'absolute',
            width: 820,
            height: 820,
            right: -56,
            top: -95,
            objectFit: 'contain',
            filter: `drop-shadow(0 8px 32px ${OG_TOKENS.imageShadow})`,
          }}
        />
      ) : (
        <div
          style={{
            position: 'absolute',
            width: 820,
            height: 820,
            right: -96,
            top: -95,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}>
          <div
            style={{
              display: 'flex',
              width: 280,
              height: 280,
              borderRadius: '50%',
              backgroundColor: OG_TOKENS.surface,
              border: `2px solid ${OG_TOKENS.border}`,
            }}
          />
        </div>
      )}

      <div
        style={{
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          width: 620,
          padding: '56px 48px',
          gap: 20,
        }}>
        <div style={{ display: 'flex', alignItems: 'flex-start', columnGap: 6 }}>
          <span
            style={{
              display: 'flex',
              position: 'relative',
              fontFamily: '"Empyrean Initialem"',
              fontWeight: 400,
              fontSize: 130,
              lineHeight: 1.24,
              marginRight: -12,
              marginBottom: -12,
            }}>
            {[
              [84, 0.05],
              [68, 0.08],
              [54, 0.12],
              [42, 0.17],
              [32, 0.24],
              [22, 0.36],
              [14, 0.6],
              [8, 1],
            ].map(([size, opacity]) => (
              <span
                key={size}
                style={{
                  position: 'absolute',
                  left: 52 - size / 2,
                  top: 52 - size / 2,
                  width: size,
                  height: size,
                  borderRadius: 9999,
                  backgroundColor: OG_TOKENS.primary,
                  opacity,
                }}
              />
            ))}
            <span
              style={{
                backgroundImage: `linear-gradient(to bottom, ${OG_TOKENS.accent}, ${OG_TOKENS.actionable}, ${OG_TOKENS.accent})`,
                backgroundClip: 'text',
                color: OG_TOKENS.transparent,
              }}>
              {data.title.slice(0, 1)}
            </span>
          </span>

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'baseline',
              alignContent: 'flex-start',
              columnGap: 16,
              paddingTop: 51,
              fontSize: 62,
              fontWeight: 700,
              fontFamily: '"Junicode"',
              color: OG_TOKENS.primary,
              lineHeight: 1.1,
            }}>
            <span>{data.title.split(' ')[0].slice(1)}</span>
            {data.title
              .split(' ')
              .slice(1)
              .map((word, index) => (
                <span key={index}>{word}</span>
              ))}
          </div>
        </div>

        {tagLine ? (
          <div
            style={{
              display: 'flex',
              fontSize: 22,
              fontWeight: 400,
              color: OG_TOKENS.emphasis,
              letterSpacing: '0.08em',
              textTransform: 'capitalize',
            }}>
            {tagLine}
          </div>
        ) : null}

        {watermarkText ? (
          <div
            style={{
              display: 'block',
              lineClamp: 5,
              fontSize: 28,
              fontFamily: '"Inter"',
              color: OG_TOKENS.text,
              opacity: 0.5,
              lineHeight: 1.5,
            }}>
            {watermarkText}
          </div>
        ) : null}

        <div
          style={{
            display: 'flex',
            fontSize: 18,
            color: OG_TOKENS.border,
            marginTop: 'auto',
            letterSpacing: '0.04em',
          }}>
          Library of Ikuisuus
        </div>
      </div>
    </div>
  );
}
