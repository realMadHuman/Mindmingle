import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import PostComposer from '../components/PostComposer';

const setup = () => {
  const onSubmit = vi.fn();
  render(<PostComposer onSubmit={onSubmit} loading={false} error="" onClearStatus={() => {}} />);
  return onSubmit;
};

describe('PostComposer', () => {
  it('requires a message', async () => {
    const onSubmit = setup();
    fireEvent.click(screen.getByRole('button', { name: /share post/i }));
    await waitFor(() => expect(screen.getByText(/write something/i)).toBeInTheDocument());
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('requires a mood so others can find the poster', async () => {
    const onSubmit = setup();
    fireEvent.change(screen.getByLabelText(/your message/i), { target: { value: 'hello' } });
    fireEvent.click(screen.getByRole('button', { name: /share post/i }));
    await waitFor(() => expect(screen.getByText(/select how you are feeling/i)).toBeInTheDocument());
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
