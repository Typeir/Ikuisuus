/**
 * @fileoverview Route handler delegating to walkHandler.
 * @description GET fetches a shallow ({@link WalkNode}) tree for a content
 * path.
 *
 * @module app/api/content/walk/route
 * @version 1.0.0
 * @author Typeir
 * @since 2026-05-03
 */

import { isMountableFolder, MOUNTABLE_FOLDERS } from '@/lib/constants/content';
import {
    handleWalkRequest,
    type WalkQueryParams,
} from '@/modules/navigation-sidebar/infrastructure/server/walkHandler';
import { NextRequest, NextResponse } from 'next/server';

/**
 * Returns a two-level-deep {@link WalkNode} array for the requested path.
 *
 * @param {NextRequest} req - Incoming request with `locale`, `path` and repeatable `mount` params; an unknown mount is a 400
 * @returns {Promise<NextResponse>} JSON array of {@link WalkNode} objects
 */
export async function GET(req: NextRequest): Promise<NextResponse> {
  const params = req.nextUrl.searchParams;
  const requested = params.getAll('mount');

  if (!requested.every(isMountableFolder)) {
    return NextResponse.json({ error: 'Unknown mount' }, { status: 400 });
  }

  const queryParams: WalkQueryParams = {
    locale: params.get('locale') || 'en',
    path: params.get('path') || '',
    mounts: MOUNTABLE_FOLDERS.filter((folder) => requested.includes(folder)),
  };

  try {
    const nodes = await handleWalkRequest(queryParams);
    return NextResponse.json(nodes);
  } catch (err) {
    return NextResponse.json(
      { error: 'Failed to walk content path' },
      { status: 500 },
    );
  }
}
