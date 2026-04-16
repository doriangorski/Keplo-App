import assert from 'assert';
import { render, screen, fireEvent } from '@testing-library/react';
import '../tests/setup-jsdom';
import { ContentPlannerV2Display } from '../client/src/components/analysis/content-planner-v2-display';

// Build analysis with 12 reviews so Show All is visible
const reviews = Array.from({ length: 12 }).map((_, i) => ({
  rating: 5,
  author: 'User',
  title: `Title ${i}`,
  description: 'desc',
  place: 'US',
  review_date: '2024-01-01',
  is_verified: true
}));

const analysis = {
  results: {
    rawReviews: reviews,
  }
} as any;

render(<ContentPlannerV2Display analysis={analysis} />);

// Should show only 10 reviews initially
assert(screen.getAllByText(/Title/).length === 10);

const toggle = screen.getByRole('button', { name: /show all/i });
fireEvent.click(toggle);
assert(screen.getAllByText(/Title/).length === 12);

fireEvent.click(screen.getByRole('button', { name: /show less/i }));
assert(screen.getAllByText(/Title/).length === 10);

console.log('Raw Reviews expand/collapse interactions passed');
