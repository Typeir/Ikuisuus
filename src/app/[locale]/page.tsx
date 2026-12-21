/**
 * @fileoverview Server entry of the home route.
 *
 * @module src/app/[locale]/page
 * @version 2.0.0
 * @author Typeir
 * @since 2026-01-17
 */

import HomePage from './HomePage';

/** Renders the route at build time or on its first request, then serves it from the cache. */
export const dynamic = 'force-static';

export default HomePage;
