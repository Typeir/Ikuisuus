/**
 * @fileoverview Unit tests for the stopgap static table.
 *
 * @module tests/unit/src/modules/labs/presentation/stopgaps/Table.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { NUM_CELL, Table } from '@/modules/labs/presentation/stopgaps/Table';

describe('Table', () => {
  it('renders the table with its attributes inside one scroll box', () => {
    render(
      <Table id='prices'>
        <tbody>
          <tr>
            <td className={NUM_CELL}>12</td>
          </tr>
        </tbody>
      </Table>,
    );
    const table = screen.getByRole('table');
    expect(table.id).toBe('prices');
    expect(table.parentElement?.tagName).toBe('DIV');
    expect(table.parentElement?.childElementCount).toBe(1);
    expect(screen.getByText('12').className).toBe(NUM_CELL);
  });
});
