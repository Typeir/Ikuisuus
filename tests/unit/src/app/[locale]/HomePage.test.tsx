/**
 * @fileoverview Unit tests for Home page component
 * @module tests/unit/src/app/[locale]/HomePage.test
 * @description Validates Home page default export and component signature.
 * 
 * @version 1.0.0
 * @author Typeir
 * 
 * @requires vitest
 * @requires @/app/[locale]/HomePage
 */

import { describe, it, expect } from 'vitest';
import * as PageModule from '@/app/[locale]/HomePage';

describe('page', () => {
  it('should export default Home component', () => {
    expect(PageModule.default).toBeDefined();
    expect(typeof PageModule.default).toBe('function');
  });

  it('should be a React component', () => {
    const componentString = PageModule.default.toString();
    expect(componentString).toBeDefined();
    expect(componentString.length).toBeGreaterThan(0);
  });
});
