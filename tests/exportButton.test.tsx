import assert from 'assert';
import { render, screen, fireEvent } from '@testing-library/react';
import '../tests/setup-jsdom';
import { Button } from '../client/src/components/ui/button';
import { Download } from 'lucide-react';

function ExportButton() {
  return (
    <Button onClick={() => window.print()}>
      <Download className="w-4 h-4 mr-2" />
      Export Report
    </Button>
  );
}

window.print = () => { (window as any).__printed = true; };

render(<ExportButton />);

const btn = screen.getByRole('button', { name: /export report/i });
fireEvent.click(btn);
assert((window as any).__printed === true);

console.log('Export report interaction passed');
