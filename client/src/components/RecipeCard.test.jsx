import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import RecipeCard from './RecipeCard.jsx';

// The card contains a favourite button; replace the real context with a simple stub.
vi.mock('../context/FavouritesContext.jsx', () => ({
  useFavourites: () => ({ isFavourite: () => false, toggle: vi.fn() }),
}));

const recipe = {
  id: 1,
  slug: 'protein-oats-bowl',
  title: 'Protein Oats Bowl',
  description: 'Creamy oats with protein powder.',
  category: 'breakfast',
  emoji: '🥣',
  calories: 420,
  protein: 32,
  prepMinutes: 10,
  tags: ['high-protein', 'quick', 'budget', 'vegetarian'],
};

function renderCard() {
  return render(
    <MemoryRouter>
      <RecipeCard recipe={recipe} />
    </MemoryRouter>,
  );
}

describe('RecipeCard', () => {
  it('links to the recipe page', () => {
    renderCard();
    expect(screen.getByRole('link', { name: 'Protein Oats Bowl' })).toHaveAttribute(
      'href',
      '/recipes/protein-oats-bowl',
    );
  });

  it('shows calories, protein and prep time', () => {
    renderCard();
    expect(screen.getByText('420 kcal')).toBeInTheDocument();
    expect(screen.getByText('32 g protein')).toBeInTheDocument();
    expect(screen.getByText('10 min')).toBeInTheDocument();
  });

  it('shows at most three goal tags', () => {
    renderCard();
    expect(screen.getByText('High Protein')).toBeInTheDocument();
    expect(screen.getByText('Budget')).toBeInTheDocument();
    expect(screen.queryByText('Vegetarian')).not.toBeInTheDocument();
  });
});
