import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import Footer from './Footer';

describe('Footer', () => {
  it('keeps the club line and offers a quiet, labelled way in to the private job desk', () => {
    render(<Footer />);
    expect(screen.getByText(/Not affiliated with the club/)).toBeInTheDocument();
    const room = screen.getByRole('link', { name: 'Dressing room (private, sign-in required)' });
    expect(room).toHaveAttribute('href', 'https://job-desk-9nn.pages.dev');
    expect(room).toHaveAttribute('rel', 'nofollow noopener');
  });
});
