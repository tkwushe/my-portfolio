import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import Walkout from './Walkout';
import { form, modules, overall } from '../data/profile';

const scene = vi.hoisted(() => ({ start: vi.fn() }));
vi.mock('./walkoutScene', () => ({ startWalkoutScene: scene.start }));

// Lets the lazy import of the scene settle.
const flush = () => act(async () => { await new Promise((resolve) => setTimeout(resolve, 0)); });

describe('Walkout', () => {
  beforeEach(() => {
    scene.start.mockReset();
  });

  afterEach(() => {
    delete window.WebGLRenderingContext;
  });

  it('shows the real module average with what it is, and my name', () => {
    render(<Walkout onDone={() => {}} />);
    expect(screen.getByText(String(overall))).toBeInTheDocument();
    expect(screen.getByText(`Average of ${modules.length} module marks`)).toBeInTheDocument();
    expect(screen.getByText('Takudzwa')).toBeInTheDocument();
  });

  it('can be skipped with the button or Escape', () => {
    const onDone = vi.fn();
    render(<Walkout onDone={onDone} />);
    expect(screen.getByRole('button', { name: 'Skip intro' })).toHaveFocus();
    fireEvent.click(screen.getByRole('button', { name: 'Skip intro' }));
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(onDone).toHaveBeenCalledTimes(2);
  });

  it('plays as CSS alone where there is no WebGL', async () => {
    const { container } = render(<Walkout onDone={() => {}} />);
    await flush();
    expect(scene.start).not.toHaveBeenCalled();
    expect(container.firstChild).not.toHaveClass('walkout--lit');
  });

  it('starts the ground behind the beats, in step with them, and frees it on the way out', async () => {
    window.WebGLRenderingContext = function WebGLRenderingContext() {};
    const stop = vi.fn();
    scene.start.mockReturnValue(stop);
    const { container, unmount } = render(<Walkout onDone={() => {}} />);
    await flush();
    const [, options] = scene.start.mock.calls[0];
    expect(options.beats).toHaveLength(3);
    expect(options.stages).toEqual(form.map((stage) => stage.x));
    expect(container.firstChild).toHaveClass('walkout--lit');
    unmount();
    expect(stop).toHaveBeenCalled();
  });

  it('stays on the CSS intro when WebGL will not start', async () => {
    window.WebGLRenderingContext = function WebGLRenderingContext() {};
    scene.start.mockReturnValue(null);
    const { container } = render(<Walkout onDone={() => {}} />);
    await flush();
    expect(scene.start).toHaveBeenCalled();
    expect(container.firstChild).not.toHaveClass('walkout--lit');
  });
});
