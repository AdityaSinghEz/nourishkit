import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import FilterPills from './FilterPills.jsx';

const options = [
  { value: 'high-protein', label: 'High Protein', count: 16 },
  { value: 'budget', label: 'Budget', count: 11 },
];

describe('FilterPills', () => {
  it('marks selected options as pressed', () => {
    render(<FilterPills label="Goals" options={options} selected={['budget']} onToggle={() => {}} />);

    expect(screen.getByRole('button', { name: /budget/i })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /high protein/i })).toHaveAttribute('aria-pressed', 'false');
  });

  it('reports which option was clicked', async () => {
    const onToggle = vi.fn();
    render(<FilterPills label="Goals" options={options} selected={[]} onToggle={onToggle} />);

    await userEvent.click(screen.getByRole('button', { name: /high protein/i }));

    expect(onToggle).toHaveBeenCalledWith('high-protein');
  });

  it('shows the recipe count next to each goal', () => {
    render(<FilterPills label="Goals" options={options} selected={[]} onToggle={() => {}} />);
    expect(screen.getByText('16')).toBeInTheDocument();
  });
});
