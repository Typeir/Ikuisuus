/**
 * @fileoverview Unit tests for the rulers, notches and creature swarm wrappers.
 *
 * @module tests/unit/src/modules/labs-economy/presentation/charts/Figures.test
 * @version 1.0.0
 * @author Typeir
 * @since 2026-12-09
 */

import { render, screen } from '@testing-library/react';
import { Caption } from '@/modules/labs-economy/presentation/blocks/Keys';
import {
  Creature,
  CreatureSwarm,
  GradeBand,
  NotchRung,
  Notches,
  Ruler,
  Rulers,
} from '@/modules/labs-economy/presentation/charts/Figures';

describe('Figures', () => {
  it('renders the rulers with a caption', () => {
    render(
      <Rulers ticks={[1]} ariaLabel='rulers'>
        <Ruler name='Coins' labels={['1 gp']} />
        <Caption>note</Caption>
      </Rulers>,
    );
    expect(screen.getByRole('img', { name: 'rulers' })).toBeInTheDocument();
    expect(screen.getByText('1 gp')).toBeInTheDocument();
    expect(screen.getByText('note').tagName).toBe('FIGCAPTION');
  });

  it('renders the notches', () => {
    const { container } = render(
      <Notches ariaLabel='notches'>
        <NotchRung
          rung='True'
          detail='2d12'
          notches={5}
          caption='up to 5 sockets'
        />
      </Notches>,
    );
    expect(container.querySelectorAll('circle')).toHaveLength(5);
  });

  it('renders the creature swarm', () => {
    const { container } = render(
      <CreatureSwarm ariaLabel='swarm' axisLabel='Lethality'>
        <GradeBand from={0} to={7} grade='Mundane' colour='ink-3' />
        <Creature lethality={1} colour='ink-3' tip='rat' />
      </CreatureSwarm>,
    );
    expect(
      container.querySelector('[data-arkhe-tip][aria-description="rat"]'),
    ).not.toBeNull();
    expect(screen.getByText('Mundane')).toBeInTheDocument();
    const nulls = [
      Ruler({ name: 'n', labels: [] }),
      NotchRung({ rung: 'r', detail: 'd', notches: 0, caption: 'c' }),
      GradeBand({ from: 0, to: 1, grade: 'g', colour: 'v' }),
      Creature({ lethality: 1, colour: 'v', tip: 't' }),
    ];
    expect(nulls).toEqual([null, null, null, null]);
  });
});
