import assert from 'assert';
import { render, screen } from '@testing-library/react';
import '../tests/setup-jsdom';
import { ContentPlannerV2Display } from '../client/src/components/analysis/content-planner-v2-display';

type Results = {
  reviewAnalysis?: any;
  rawReviews?: any[];
  priorityActions?: any;
  deepResearch?: any;
  contentPlan?: any;
  demographics?: any;
  rufusAnalysis?: any;
};

function renderWithSections(sections: Results) {
  const analysis = { results: sections } as any;
  render(<ContentPlannerV2Display analysis={analysis} />);
}

// Tabs should render when data present
renderWithSections({
  reviewAnalysis: { summary: {} },
  rawReviews: [{ rating: 5 }],
  priorityActions: { items: [] },
  deepResearch: { data: true },
  contentPlan: { data: true },
  demographics: { data: true },
  rufusAnalysis: { data: true }
});

assert(screen.getByRole('tab', { name: /review analysis/i }));
assert(screen.getByRole('tab', { name: /raw reviews/i }));
assert(screen.getByRole('tab', { name: /priority actions/i }));
assert(screen.getByRole('tab', { name: /deep research/i }));
assert(screen.getByRole('tab', { name: /content plan/i }));
assert(screen.getByRole('tab', { name: /demographics/i }));
assert(screen.getByRole('tab', { name: /rufus analysis/i }));

// Tabs should hide when section missing
renderWithSections({ reviewAnalysis: { summary: {} } });
const tabNames = [
  /raw reviews/i,
  /priority actions/i,
  /deep research/i,
  /content plan/i,
  /demographics/i,
  /rufus analysis/i
];
for (const name of tabNames) {
  assert(screen.queryByRole('tab', { name }) === null);
}

console.log('Dashboard tab rendering tests passed');
