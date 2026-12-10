import { describe, expect, it, vi } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { ErrorState } from './ErrorState.jsx';

describe('ErrorState', () => {
  it('renders the provided title and message', () => {
    const html = renderToStaticMarkup(
      <ErrorState title="Failed to load users" message="Server returned 500." onRetry={() => {}} />
    );
    expect(html).toContain('Failed to load users');
    expect(html).toContain('Server returned 500.');
    expect(html).toContain('Retry');
  });

  it('omits the Retry button when onRetry is not provided and wires onClick when provided', () => {
    const noRetryHtml = renderToStaticMarkup(<ErrorState message="Network error" />);
    expect(noRetryHtml).toContain('Network error');
    expect(noRetryHtml).not.toContain('Retry');

    const refetch = vi.fn();
    const element = ErrorState({ message: 'Try again', onRetry: refetch });
    const button = element.props.children[3];
    button.props.onClick();
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
